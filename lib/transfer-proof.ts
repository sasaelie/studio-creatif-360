import 'server-only'
import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto'
import sharp from 'sharp'
import { studioScope } from './studio-scope'

const maxEdge = 1440
const sha256 = (value: string) => createHash('sha256').update(value).digest('hex')

function proofKey() {
  const key = process.env.STUDIO_PROOF_KEY
  return key && /^[0-9a-f]{64}$/.test(key) ? key : null
}

export function acceptsProofs() {
  return Boolean(proofKey())
}

export function submittedImage(form: FormData) {
  if (!(form instanceof FormData) || Array.from(form.keys()).length !== 1) return null
  const image = form.get('image')
  return image instanceof File && image.type === 'image/jpeg' && image.size > 0 && image.size <= 168000 ? image : null
}

// Le format annoncé et les contrôles du navigateur ne suffisent pas. Décoder les
// pixels et les réencoder sans reprendre le nom, les métadonnées ni le fichier.
async function normalize(file: File) {
  const input = Buffer.from(await file.arrayBuffer())
  try {
    if (input.length < 4 || input.readUInt16BE() !== 0xffd8 || input.readUInt16BE(input.length - 2) !== 0xffd9) return null
    const source = sharp(input, { limitInputPixels: maxEdge ** 2, failOn: 'warning' })
    const info = await source.metadata()
    if (info.format !== 'jpeg' || info.width > maxEdge || info.height > maxEdge || (info.pages ?? 1) !== 1) return null
    for (const quality of [86, 65, 45]) {
      const jpeg = await source.clone().rotate().jpeg({ quality }).toBuffer()
      if (jpeg.length <= 210000) return jpeg
      jpeg.fill(0)
    }
  } catch {
    // Une erreur de décodage peut contenir des données du fichier.
    return null
  } finally {
    input.fill(0)
  }
  return null
}

// À la lecture, la base recalcule l’empreinte à partir de la demande associée
// à l’inscription. Aucune référence privée ne doit être transmise à l’équipe.
function context(requestHash: string) {
  return Buffer.from('studio-proof/v1/' + studioScope() + '/' + requestHash)
}

export async function sealProof(file: File, request: string) {
  const key = proofKey()
  if (!key) return null
  const jpeg = await normalize(file)
  if (!jpeg) return null
  try {
    const iv = randomBytes(12)
    const cipher = createCipheriv('aes-256-gcm', Buffer.from(key, 'hex'), iv)
    cipher.setAAD(context(sha256(request.toLowerCase())))
    const data = Buffer.concat([cipher.update(jpeg), cipher.final()])
    return {
      p_writer: sha256('studio-proof-writer/v1/' + studioScope() + '/' + key),
      p_ciphertext: Buffer.concat([iv, cipher.getAuthTag(), data]).toString('base64'),
    }
  } finally {
    jpeg.fill(0)
  }
}

export function openProof(value: unknown) {
  const key = proofKey()
  if (!key || typeof value !== 'string' || value.length > 300065 ||
      !/^[a-f0-9]{64}:[A-Za-z0-9+/]+={0,2}$/.test(value)) return null
  const bytes = Buffer.from(value.slice(65), 'base64')
  if (bytes.length <= 28 || bytes.length > 210028) return null
  const cipher = createDecipheriv('aes-256-gcm', Buffer.from(key, 'hex'), bytes.subarray(0, 12))
  cipher.setAuthTag(bytes.subarray(12, 28))
  cipher.setAAD(context(value.slice(0, 64)))
  const image = cipher.update(bytes.subarray(28))
  try {
    cipher.final()
    return image.toString('base64')
  } catch {
    return null
  } finally {
    image.fill(0)
  }
}
