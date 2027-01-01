// Exécuter avec Node 24, sans accès réseau.
import { strict as assert } from 'node:assert'
import { registerHooks } from 'node:module'
import { test } from 'node:test'
import sharp from 'sharp'

const hooks = registerHooks({
  resolve(specifier, context, next) {
    if (specifier === 'server-only') return { shortCircuit: true, url: 'data:text/javascript,' }
    return next(specifier, context)
  },
})
const { readPhoto, openPhoto } = await import('../components/messages/photo-server.ts')
hooks.deregister()

function jpeg(bytes) { return new File([bytes], 'image.jpg', { type: 'image/jpeg' }) }
function picture(width) {
  return sharp({ create: { width, height: 24, channels: 3, background: '#edc9d4' } })
}

test('la photo privée est réencodée sans métadonnées et reste lisible', async () => {
  const clean = await readPhoto(jpeg(await picture(32).withMetadata().jpeg().toBuffer()))
  assert.ok(clean)
  const data = await openPhoto(clean)
  assert.ok(data)
  const meta = await sharp(data).metadata()
  assert.equal(meta.width, 32)
  assert.equal(meta.format, 'jpeg')
  assert.equal(meta.exif, undefined)
  assert.equal(meta.icc, undefined)
})

test('filtrage de la taille, du contenu, du décodage et des dimensions', async () => {
  assert.equal(await readPhoto(jpeg(Buffer.alloc(180001))), null)
  assert.equal(await readPhoto(jpeg(await picture(10).png().toBuffer())), null)
  assert.equal(await readPhoto(jpeg(await picture(1281).jpeg().toBuffer())), null)
  const broken = Buffer.from('ffd8ff00000000ffd9', 'hex')
  assert.equal(await readPhoto(jpeg(broken)), null)
  assert.equal(await openPhoto(broken.toString('base64')), null)
  assert.equal(await openPhoto('data:image/jpeg;base64,' + broken.toString('base64')), null)
})
