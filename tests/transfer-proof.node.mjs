// Exécuter sous Node 24, sans accès réseau, avec des images et clés éphémères.
import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { createHash, randomBytes, randomUUID } from 'node:crypto'
import { registerHooks } from 'node:module'
import sharp from 'sharp'

const hooks = registerHooks({
  resolve(specifier, context, next) {
    if (specifier === 'server-only') return { shortCircuit: true, url: 'data:text/javascript,' }
    return next(specifier === './studio-scope' ? specifier + '.ts' : specifier, context)
  },
})
const { submittedImage, sealProof, openProof, acceptsProofs } = await import('../lib/transfer-proof.ts')
hooks.deregister()

process.env.VERCEL_ENV = 'preview'
const key = randomBytes(32).toString('hex')
const request = randomUUID()
const hash = input => createHash('sha256').update(input).digest('hex')
const sample = (width = 270) => sharp({ create: { width, height: 140, channels: 3, background: '#decafb' } })
const photo = source => new File([source], 'capture.jpg', { type: 'image/jpeg' })
const jpeg = photo(await sample().withMetadata().jpeg().toBuffer())

test('aucun envoi ni ouverture sans clé', async () => {
  delete process.env.STUDIO_PROOF_KEY
  assert.equal(acceptsProofs(), false)
  assert.equal(await sealProof(jpeg, request), null)
  assert.equal(openProof(''), null)
})

test('le dépôt exige un seul aperçu JPEG non vide et de taille bornée', () => {
  const form = new FormData()
  for (const value of [null, '', photo(''), photo(new Uint8Array(168001)), new File(['texte'], 'texte.txt')]) {
    if (value !== null) form.set('image', value)
    assert.equal(submittedImage(form), null)
  }
  form.set('image', jpeg)
  assert.ok(submittedImage(form))
  form.append('image', jpeg)
  assert.equal(submittedImage(form), null)
})

test('refus des images illisibles, mal étiquetées ou hors dimensions', async () => {
  process.env.STUDIO_PROOF_KEY = key
  for (const value of [Buffer.from([255, 216, 7, 255, 217]), await sample().png().toBuffer(), await sample(1441).jpeg().toBuffer()]) {
    assert.equal(await sealProof(photo(value), request), null)
  }
})

test('le JPEG réencodé perd les métadonnées et reste associé à la demande et au périmètre', async () => {
  process.env.STUDIO_PROOF_KEY = key
  const proof = await sealProof(jpeg, request.toUpperCase())
  assert.ok(proof)
  assert.ok(proof.p_writer === hash('studio-proof-writer/v1/preview/' + key))
  const other = await sealProof(jpeg, request)
  assert.ok(proof.p_ciphertext !== other.p_ciphertext)
  const stored = hash(request) + ':' + proof.p_ciphertext
  const result = openProof(stored)
  assert.ok(result)
  const image = await sharp(Buffer.from(result, 'base64')).metadata()
  assert.equal(image.format, 'jpeg')
  assert.equal(image.width, 270)
  assert.equal(image.exif, undefined)
  assert.equal(image.icc, undefined)
  assert.equal(openProof(hash(randomUUID()) + ':' + proof.p_ciphertext), null)
  assert.equal(openProof(stored.slice(0, -4)), null)
  process.env.STUDIO_PROOF_KEY = randomBytes(32).toString('hex')
  assert.equal(openProof(stored), null)
  process.env.STUDIO_PROOF_KEY = key
  process.env.VERCEL_ENV = process.env.VERCEL_TARGET_ENV = 'production'
  assert.equal(openProof(stored), null)
})
