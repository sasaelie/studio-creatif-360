import { prepareProof } from '@/lib/demo-proof'

// Les contrôles des JPEG et PNG du Studio s’appliquent aussi aux photos d’atelier.
// La photo originale, son nom et ses métadonnées restent dans le navigateur.
export async function preparePhoto(file: File): Promise<{ file: File } | { error: string }> {
  const validated = await prepareProof(file, 'photo-atelier')
  if ('error' in validated) return validated
  const canvas = document.createElement('canvas')
  const image = new Image()
  const source = URL.createObjectURL(validated.proof.file)
  try {
    image.src = source
    await image.decode()
    for (const edge of [1280, 900, 640]) {
      const ratio = Math.min(1, edge / Math.max(image.naturalWidth, image.naturalHeight))
      canvas.width = Math.max(1, Math.round(image.naturalWidth * ratio))
      canvas.height = Math.max(1, Math.round(image.naturalHeight * ratio))
      const context = canvas.getContext('2d', { alpha: false })
      if (!context) break
      context.drawImage(image, 0, 0, canvas.width, canvas.height)
      for (const quality of [.84, .64]) {
        const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', quality))
        if (blob?.type === 'image/jpeg' && blob.size && blob.size <= 180000) {
          return { file: new File([blob], 'photo.jpg', { type: blob.type }) }
        }
      }
    }
  } catch {
    return { error: 'Cette photo est illisible. Essayez une autre image.' }
  } finally {
    URL.revokeObjectURL(source)
    canvas.height = canvas.width = 0
  }
  return { error: 'La photo est trop détaillée. Recadrez-la avant de réessayer.' }
}
