// Exécuter avec Node 24 dans un processus isolé. Aucun appel réseau, y compris pour Supabase et Resend.
import { registerHooks } from 'node:module'
import { strict as assert } from 'node:assert'
import { beforeEach, test } from 'node:test'

const request = '347d3ade-f128-4c64-a79e-460d03f9d351'
const participant = 'participant@example.test'
const studio = 'atelier@example.test'
const slot = {
  id: 'atelier', title: 'Une trousse', audience: 'adultes', starts_at: '2028-07-14T13:15:00Z',
  minutes: 120, price_cents: 3000, payment: 'virement', paid: false,
}
const calls = []
let contact, ticket, authorised, responses

// Isoler les lectures serveur, tout en exécutant le véritable code d’envoi.
globalThis.studioMailFixture = {
  ticket: () => ticket,
  contact: () => contact,
  confirmation: (_client, name, params) => {
    assert.equal(name, 'studio_admin_confirmation')
    assert.deepEqual(params, { p_id: 'atelier', p_booking: 'inscription' })
    return authorised ? { request, ticket, email: participant } : null
  },
}
const mocks = new Map([
  ['server-only', ''],
  ['./studio-supabase', 'export const studioClient = () => ({rpc: () => ({data: studioMailFixture.ticket()})})'],
  ['./contact-store', 'export const notificationAddress = () => studioMailFixture.contact()'],
  ['./admin-workshops', 'export const workshopRpc = studioMailFixture.confirmation'],
])
const hooks = registerHooks({
  resolve(specifier, context, next) {
    if (mocks.has(specifier)) return { shortCircuit: true, url: 'data:text/javascript,' + encodeURIComponent(mocks.get(specifier)) }
    if (/^\.{1,2}\//.test(specifier) && !specifier.endsWith('.ts')) specifier += '.ts'
    return next(specifier, context)
  },
})
const { notifyBooking, notifyPayment } = await import('../lib/booking-notifications.ts')
hooks.deregister()

beforeEach(() => {
  Object.assign(process.env, {
    VERCEL_ENV: 'production', VERCEL_TARGET_ENV: 'production', RESEND_API_KEY: 'fictive',
    STUDIO_E2E: '0', STUDIO_DEMO: '0',
  })
  contact = studio
  ticket = { ...slot }
  authorised = true
  responses = []
  calls.length = 0
  globalThis.fetch = async (url, init) => {
    calls.push({ url, headers: init.headers, body: JSON.parse(init.body) })
    const status = responses.shift() ?? 200
    return Response.json(status === 200 ? { id: 'accepté' } : { error: 'test' }, { status })
  }
})

test('avis, suivi et confirmation ont des destinataires et des clés distincts', async () => {
  assert.equal(await notifyBooking(request, participant), 'accepted')
  assert.equal(calls.length, 2)
  const [follow, notice] = calls
  assert.deepEqual(follow.body.to, [participant])
  assert.equal(follow.body.reply_to, studio)
  assert.deepEqual(notice.body.to, [studio])
  assert.ok(!JSON.stringify(notice).includes(request))
  assert.match(follow.body.subject, /attente/)
  assert.ok(follow.body.text.includes('#' + request))
  await notifyBooking(request, participant)
  assert.deepEqual(calls[2], follow)
  assert.deepEqual(calls[3], notice)
  ticket.paid = true
  assert.equal(await notifyPayment({}, 'atelier', 'inscription'), 'accepted')
  const confirmation = calls[4]
  assert.deepEqual(confirmation.body.to, [participant])
  assert.match(confirmation.body.subject, /confirmée/)
  assert.equal(new Set(calls.map(c => c.headers['Idempotency-Key'])).size, 3)
  for (const call of calls) {
    assert.equal(call.url, 'https://api.resend.com/emails')
    assert.equal(call.headers.Authorization, 'Bearer fictive')
    assert.ok(!JSON.stringify(call.headers).includes(request))
    assert.equal(call.body.from, 'StudioCreatif360 <reservations@studiocreatif360.be>')
  }
})

test('une validation après archivage utilise la fiche ciblée, sans relire le planning', async () => {
  ticket.starts_at = '2020-06-07T10:00:00Z'
  ticket.paid = true
  assert.equal(await notifyPayment({}, 'atelier', 'inscription'), 'accepted')
  assert.equal(calls.length, 1)
  assert.deepEqual(calls[0].body.to, [participant])
  assert.ok(calls[0].body.text.includes('#' + request))
})

test('pas de confirmation avant contrôle du paiement ou sans autorisation', async () => {
  assert.equal(await notifyPayment({}, 'atelier', 'inscription'), 'manual')
  ticket.paid = true
  authorised = false
  assert.equal(await notifyPayment({}, 'atelier', 'inscription'), 'manual')
  assert.equal(calls.length, 0)
})

test('sur place, confirmation immédiate et aucun nouvel envoi lors de l’encaissement', async () => {
  ticket.payment = 'sur_place'
  assert.equal(await notifyBooking(request, participant), 'accepted')
  assert.match(calls[0].body.subject, /confirmée/)
  ticket.paid = true
  assert.equal(await notifyPayment({}, 'atelier', 'inscription'), 'skipped')
  assert.equal(calls.length, 2)
})

test('aucun envoi en aperçu ou simulation, sans clé ou sans billet', async () => {
  for (const [key, value] of [['VERCEL_ENV', 'preview'], ['VERCEL_TARGET_ENV', 'test'], ['STUDIO_DEMO', '1'], ['STUDIO_E2E', '1']]) {
    const previous = process.env[key]
    process.env[key] = value
    assert.equal(await notifyBooking(request, participant), 'skipped')
    assert.equal(await notifyPayment({}, 'atelier', 'inscription'), 'skipped')
    process.env[key] = previous
  }
  delete process.env.RESEND_API_KEY
  assert.equal(await notifyBooking(request, participant), 'manual')
  process.env.RESEND_API_KEY = 'fictive'
  ticket = null
  assert.equal(await notifyBooking(request, participant), 'manual')
  assert.equal(calls.length, 0)
})

test('aucune copie à une adresse de repli si le contact est indisponible', async () => {
  contact = null
  assert.equal(await notifyBooking(request, participant), 'accepted')
  assert.equal(calls.length, 1)
  assert.deepEqual(calls[0].body.to, [participant])
  assert.ok(!calls[0].body.reply_to)
})

test('incident temporaire, reprise identique, puis partage manuel en cas de refus', async () => {
  ticket.paid = true
  responses = [503, 200, 403]
  assert.equal(await notifyPayment({}, 'atelier', 'inscription'), 'accepted')
  assert.deepEqual(calls[0], calls[1])
  assert.equal(await notifyPayment({}, 'atelier', 'inscription'), 'manual')
  assert.equal(calls.length, 3)
})
