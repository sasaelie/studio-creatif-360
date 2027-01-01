const maxBytes = 3 * 1024 * 1024
const maxEdge = 8192
const maxPixels = 25_000_000
const previewEdge = 2048
const unreadable = 'Choisissez une image JPEG ou PNG lisible.'
const prepared = new WeakMap<object, string>()

type Dimensions = { width: number; height: number }
type ImageProof = { kind: 'image'; file: File }

function allowed({ width, height }: Dimensions) {
  return width > 0 && height > 0 && width <= maxEdge && height <= maxEdge && width * height <= maxPixels
}

function pngDimensions(data: DataView): Dimensions | null {
  if (data.byteLength < 45 || data.getUint32(0) !== 0x89504e47 || data.getUint32(4) !== 0x0d0a1a0a ||
      data.getUint32(8) !== 13 || data.getUint32(12) !== 0x49484452) return null
  const dimensions = { width: data.getUint32(16), height: data.getUint32(20) }
  // Une seule image fixe, avec un en-tête IHDR unique et un bloc de fin IEND.
  let hasPixels = false
  let offset = 33
  while (offset + 12 <= data.byteLength) {
    const length = data.getUint32(offset)
    const type = data.getUint32(offset + 4)
    offset += length + 12
    if (type === 0x49484452 || type === 0x6163544c) return null // IHDR répété ou animation acTL
    if (type === 0x49444154 && length) hasPixels = true // IDAT
    if (type === 0x49454e44) return !length && hasPixels && offset === data.byteLength ? dimensions : null
  }
  return null
}

function jpegDimensions(data: DataView): Dimensions | null {
  const end = data.byteLength - 2
  if (end < 4 || data.getUint16(0) !== 0xffd8 || data.getUint16(end) !== 0xffd9) return null
  // Sauter les segments entiers pour ignorer les miniatures JPEG des métadonnées EXIF.
  let offset = 2
  let dimensions: Dimensions | null = null
  while (offset < end) {
    if (data.getUint8(offset++) !== 0xff) return null
    while (offset < end && data.getUint8(offset) === 0xff) offset++
    if (offset + 3 > end) return null
    const marker = data.getUint8(offset++)
    const length = data.getUint16(offset)
    if (length < 2 || offset + length > end) return null
    if (marker === 0xda) return dimensions // Début des données de l’image.
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      if (dimensions || length < 11 || length !== 8 + 3 * data.getUint8(offset + 7)) return null
      dimensions = { width: data.getUint16(offset + 5), height: data.getUint16(offset + 3) }
    }
    offset += length
  }
  return null
}

function encode(canvas: HTMLCanvasElement, quality: number) {
  return new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', quality))
}

async function normalize(file: File): Promise<File | null> {
  const canvas = document.createElement('canvas')
  const image = new Image()
  try {
    const source = URL.createObjectURL(file)
    try {
      image.src = source
      await image.decode()
      // Le navigateur applique l’orientation du téléphone avant la mise à l’échelle.
      const { naturalWidth: width, naturalHeight: height } = image
      if (!allowed({ width, height })) return null
      const ratio = Math.min(1, previewEdge / Math.max(width, height))
      canvas.width = Math.max(1, Math.round(width * ratio))
      canvas.height = Math.max(1, Math.round(height * ratio))
      const context = canvas.getContext('2d', { alpha: false })
      if (!context) return null
      context.fillStyle = '#fff'
      context.fillRect(0, 0, canvas.width, canvas.height)
      context.imageSmoothingQuality = 'high'
      context.drawImage(image, 0, 0, canvas.width, canvas.height)
    } finally {
      image.removeAttribute('src')
      URL.revokeObjectURL(source)
    }
    // Ne conserver que les pixels réencodés, sans nom ni métadonnées du fichier fourni.
    let blob = await encode(canvas, .9)
    if (blob && blob.size > maxBytes) blob = await encode(canvas, .72)
    if (!blob?.size || blob.size > maxBytes || blob.type !== 'image/jpeg') return null
    return new File([blob], 'justificatif-essai.jpg', { type: blob.type })
  } finally {
    canvas.width = canvas.height = 0
  }
}

export async function prepareProof(file: File, registration: string): Promise<{ proof: ImageProof } | { error: string }> {
  if (typeof registration !== 'string' || !registration.trim()) return { error: 'Demande introuvable.' }
  if (!(file instanceof File) || !file.size) return { error: unreadable }
  if (file.size > maxBytes) return { error: 'Choisissez une image JPEG ou PNG de 3 Mo maximum.' }
  const jpeg = file.type === 'image/jpeg' && /\.jpe?g$/i.test(file.name)
  const png = file.type === 'image/png' && /\.png$/i.test(file.name)
  if (!jpeg && !png) return { error: 'Vérifiez le format et l’extension de votre image JPEG ou PNG.' }

  try {
    const bytes = new DataView(await file.arrayBuffer())
    const dimensions = jpeg ? jpegDimensions(bytes) : pngDimensions(bytes)
    if (!dimensions) return { error: unreadable }
    if (!allowed(dimensions)) return { error: 'Réduisez l’image à 25 mégapixels et 8 192 pixels par côté maximum.' }
    const normalized = await normalize(file)
    if (!normalized) return { error: unreadable }
    const proof = Object.freeze({ kind: 'image' as const, file: Object.freeze(normalized) })
    prepared.set(proof, registration)
    return Object.freeze({ proof })
  } catch (error) {
    console.warn('[demo-proof.ts > prepareProof] Image illisible, type reçu', error instanceof Error ? error.name : typeof error)
    return { error: unreadable }
  }
}

export function isPreparedProof(proof: unknown, registration: string): boolean {
  return typeof registration === 'string' && typeof proof === 'object' && proof !== null && prepared.get(proof) === registration
}
