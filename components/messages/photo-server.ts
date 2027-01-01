import 'server-only'
import sharp from 'sharp'

// Deux frontières indépendantes. Le navigateur et la base peuvent tous deux
// fournir des octets inattendus. Ne jamais servir le contenu brut comme image.
async function normalize(bytes: Buffer): Promise<Buffer | null> {
  try {
    if (bytes.length < 4 || bytes.length > 180000 || bytes.readUInt16BE(0) !== 0xffd8 ||
        bytes.readUInt16BE(bytes.length - 2) !== 0xffd9) return null
    const input = sharp(bytes, { limitInputPixels: 1280 ** 2, failOn: 'warning' })
    const info = await input.metadata()
    if (info.format !== 'jpeg' || info.width > 1280 || info.height > 1280 || (info.pages ?? 1) !== 1) return null
    for (const quality of [86, 66, 45]) {
      const jpeg = await input.clone().rotate().jpeg({ quality }).toBuffer()
      if (jpeg.length <= 180000) return jpeg
    }
  } catch {
    // Une erreur du décodeur peut révéler des métadonnées.
    return null
  } finally {
    bytes.fill(0)
  }
  return null
}

export async function readPhoto(file: File): Promise<string | null> {
  if (!(file instanceof File) || file.type !== 'image/jpeg' || !file.size || file.size > 180000) return null
  const clean = await normalize(Buffer.from(await file.arrayBuffer()))
  return clean?.toString('base64') ?? null
}

export async function openPhoto(data: unknown): Promise<Buffer | null> {
  if (typeof data !== 'string' || data.length > 240000 || data.length % 4 !== 0 ||
      !/^\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(data)) return null
  return normalize(Buffer.from(data, 'base64'))
}
