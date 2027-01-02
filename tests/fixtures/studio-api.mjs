import { createServer } from 'node:http'
import { createHash } from 'node:crypto'

const origin = 'http://127.0.0.1:37391'
const env = process.env
const adminEmail = (env.STUDIO_ADMIN_EMAILS || env.STUDIO_ADMIN_EMAIL)?.split(',')[0].trim()
if (env.STUDIO_E2E !== '1' || env.STUDIO_SUPABASE_URL !== origin ||
    env.STUDIO_SUPABASE_PUBLISHABLE_KEY !== 'studio-local-publishable' ||
    adminEmail !== 'admin@example.test' || env.VERCEL_ENV === 'production') {
  throw new Error('[studio-api.mjs > démarrage] Configuration locale fictive requise.')
}

// La saisie administrateur correspond à l’heure de Bruxelles, quel que soit le fuseau de la machine.
process.env.TZ = 'Europe/Brussels'
const user = {
  id: '00000000-0000-4000-8000-000000000001', email: adminEmail,
  email_confirmed_at: new Date().toISOString(), is_anonymous: false,
}
const contact = {
  email: 'contact-ateliers@example.test', whatsapp: '', note: '',
  revision: '00000000-0000-4000-8000-000000000002',
}
let workshops = []
let signedIn = false
let bank = emptyBank()
let paypal = { handle: null, revision: crypto.randomUUID() }
const paypalProfiles = new WeakMap()
// Les coordonnées mémorisées ne font jamais partie des listes de séances ou d’inscrits.
const bookingAccounts = new WeakMap()
// Uniquement le contenu chiffré, distinct des données de l’inscription.
const proofs = new WeakMap()

function emptyBank() {
  return { iban: null, beneficiary: null, revision: crypto.randomUUID() }
}

function currentAccount() {
  return { iban: bank.iban, beneficiary: bank.beneficiary }
}

function bankDetails({ p_workshop, p_request }) {
  if (p_request && !p_workshop) {
    const booking = workshops.find(slot => slot.bookings.has(p_request))?.bookings.get(p_request)
    if (!booking || booking.paid) return null
    return bookingAccounts.get(booking) ?? null
  }
  const slot = findWorkshop(p_workshop)
  if (p_request || !slot || slot.closed || slot.price_cents <= 0 || !slot.payments.includes('virement') ||
      Date.parse(slot.starts_at) <= Date.now() || slot.bookings.size >= slot.capacity) return null
  return currentAccount()
}

function findWorkshop(id) {
  return workshops.find(slot => slot.id === id)
}

function validWorkshop({ title, audience, capacity, price_cents, payments, description = '', materials = '' }) {
  return typeof title === 'string' && title.trim().length >= 3 && title.trim().length <= 100 && !/\p{Cc}/u.test(title) &&
    typeof description === 'string' && description.length <= 2000 &&
    typeof materials === 'string' && materials.length <= 1000 &&
    ['adultes', 'enfants'].includes(audience) && Number.isInteger(capacity) && capacity >= 1 && capacity <= 5 &&
    Number.isInteger(price_cents) && price_cents >= 0 && price_cents <= 50000 &&
    Array.isArray(payments) && payments.length > 0 && new Set(payments).size === payments.length &&
    payments.every(method => ['sur_place', 'virement', 'paypal'].includes(method))
}

function localStart({ date, time, minutes }) {
  if (typeof date !== 'string' || typeof time !== 'string' ||
      !/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:[0-5]\d$/.test(time) || time < '08:00' || time > '21:00' ||
      !Number.isInteger(minutes) || minutes < 30 || minutes > 240) return null
  const start = new Date(date + 'T' + time)
  const last = new Date()
  last.setDate(last.getDate() + 365)
  last.setHours(23, 59, 59, 999)
  if (start.getDate() !== Number(date.slice(-2)) || start <= new Date() || start > last ||
      start.getDate() !== new Date(start.getTime() + minutes * 60000).getDate()) return null
  return start
}

function conflicts(planned, includeSeries = false) {
  const end = slot => Date.parse(slot.starts_at) + slot.minutes * 60000
  const overlaps = (a, b) => Date.parse(a.starts_at) < end(b) && Date.parse(b.starts_at) < end(a)
  return planned.some((next, index) =>
    planned.some((other, i) => i < index && overlaps(next, other)) ||
    workshops.some(old => old.id !== next.id && overlaps(next, old) &&
      (!old.closed || old.bookings.size || (includeSeries && old.series_id === next.series_id))))
}

// Chaque publication a son propre identifiant, même pour deux ateliers de même nom.
function createWorkshop(params) {
  const series_id = crypto.randomUUID()
  const details = {
    description: params.p_details?.description, materials: params.p_details?.materials,
    title: params.p_title, audience: params.p_audience, capacity: params.p_capacity,
    price_cents: params.p_price_cents, payments: params.p_payments ?? ['sur_place'],
  }
  if (!validWorkshop(details)) return 'invalid'
  let slots = params.p_slots
  if (slots === undefined) {
    const count = params.p_count ?? 1
    const [date, time] = String(params.p_start_local).split('T')
    const first = localStart({ date, time, minutes: params.p_minutes })
    if (!first || !Number.isInteger(count) || count < 1 || count > 52) return 'invalid'
    slots = Array.from({ length: count }, (_, index) => ({
      date: new Date(Date.parse(date) + index * 7 * 86400000).toISOString().slice(0, 10),
      time, minutes: params.p_minutes,
    }))
  }
  if (!Array.isArray(slots) || !slots.length || slots.length > 364) return 'invalid'
  const additions = []
  for (const slot of slots) {
    const start = slot && localStart(slot)
    if (!start) return 'invalid'
    additions.push({
      ...details, title: details.title.trim(), id: crypto.randomUUID(), series_id, starts_at: start.toISOString(), minutes: slot.minutes,
      closed: params.p_closed ?? false, draft: params.p_closed ?? false, bookings: new Map(),
    })
  }
  if (conflicts(additions)) return 'conflict'
  workshops.push(...additions)
  workshops.sort((a, b) => a.starts_at.localeCompare(b.starts_at))
  return 'created'
}

function seriesSummary(id) {
  const selected = findWorkshop(id)
  if (!selected) return null
  const series = workshops.filter(slot => slot.series_id === selected.series_id)
  const snapshot = series.map(({ bookings, ...slot }) => [slot,
    [...bookings.values()].map(person => [person.id, person.payment, person.paid])])
  const version = createHash('sha256').update(JSON.stringify(snapshot)).digest('hex')
  const dates = series.map(({ starts_at, minutes, bookings }) => ({
    starts_at, minutes, bookings: bookings.size, paid: [...bookings.values()].filter(person => person.paid).length,
  }))
  return { version, dates }
}

function manageSeries({ p_id, p_action, p_changes, p_version }) {
  const summary = seriesSummary(p_id)
  if (!summary || !/^[a-f0-9]{64}$/.test(p_version) || !p_changes ||
      typeof p_changes !== 'object' || Array.isArray(p_changes)) return 'invalid'
  const keys = Object.keys(p_changes)
  const start = p_action === 'adjust' && localStart(p_changes)
  if (p_action === 'edit') {
    if (keys.some(key => !['title', 'audience', 'capacity', 'price_cents', 'payments', 'description', 'materials'].includes(key)) ||
        !validWorkshop(p_changes)) return 'invalid'
  } else if (p_action === 'adjust') {
    if (keys.length !== 3 || !start) return 'invalid'
  } else if (!['draft', 'publish'].includes(p_action) || keys.length) return 'invalid'
  if (p_version !== summary.version) return 'changed'
  const anchor = findWorkshop(p_id)
  const targets = workshops.filter(slot => slot.series_id === anchor.series_id &&
    Date.parse(slot.starts_at) > Date.now() && (p_action !== 'adjust' || slot === anchor))
  if (!targets.length) return 'invalid'
  if (['edit', 'adjust'].includes(p_action) && targets.some(slot => slot.bookings.size)) return 'booked'
  if (p_action === 'adjust') {
    const next = { ...anchor, starts_at: start.toISOString(), minutes: p_changes.minutes }
    if (conflicts([next], true)) return 'conflict'
    Object.assign(anchor, next)
    workshops.sort((a, b) => a.starts_at.localeCompare(b.starts_at))
  } else if (p_action === 'edit') {
    for (const slot of targets) Object.assign(slot, p_changes, { title: p_changes.title.trim() })
  } else {
    const draft = p_action === 'draft'
    if (!draft && conflicts(targets, true)) return 'conflict'
    for (const slot of targets) Object.assign(slot, { draft, closed: draft })
  }
  return 'updated'
}

function deleteSeries(params) {
  const summary = seriesSummary(params.p_id)
  if (!summary || params.p_confirm !== true || !/^[a-f0-9]{64}$/.test(params.p_version)) return 'invalid'
  if (params.p_version !== summary.version) return 'changed'
  const series = findWorkshop(params.p_id).series_id
  workshops = workshops.filter(slot => slot.series_id !== series)
  return 'deleted'
}

// Les garanties de concurrence sont testées en SQL.
function reserve(params) {
  const workshop = findWorkshop(params.p_id)
  if (!workshop || workshop.closed || Date.parse(workshop.starts_at) <= Date.now()) return 'closed'
  if (workshop.bookings.size >= workshop.capacity) return 'full'
  const minor = workshop.audience === 'enfants'
  if (!params.p_request || params.p_privacy !== true || params.p_minor !== minor ||
      (minor ? params.p_parental !== true || !params.p_guardian : params.p_guardian !== null) ||
      !params.p_first || !params.p_last ||
      !params.p_email || params.p_phone !== '' || !workshop.payments.includes(params.p_payment)) return 'invalid'
  const booking = {
    id: crypto.randomUUID(),
    first_name: params.p_first, last_name: params.p_last,
    email: params.p_email, phone: params.p_phone, guardian: params.p_guardian,
    payment: params.p_payment, paid: false, reference: 'SC-' + params.p_request.slice(0, 8).toUpperCase(),
  }
  if (booking.payment === 'virement' && workshop.price_cents > 0) bookingAccounts.set(booking, currentAccount())
  if (booking.payment === 'paypal' && workshop.price_cents > 0) {
    if (!paypal.handle) return 'invalid'
    paypalProfiles.set(booking, { handle: paypal.handle })
  }
  workshop.bookings.set(params.p_request, booking)
  return 'booked'
}

function ticket(params) {
  const workshop = workshops.find(slot => slot.bookings.has(params.p_request))
  const booking = workshop?.bookings.get(params.p_request)
  if (!booking) return null
  const { title, audience, starts_at, minutes, price_cents } = workshop
  return { title, audience, starts_at, minutes, price_cents, payment: booking.payment, paid: booking.paid }
}

function pendingTransfer(requestId) {
  const slot = workshops.find(item => item.bookings.has(requestId))
  const person = slot?.bookings.get(requestId)
  return slot?.price_cents > 0 && person?.payment === 'virement' && !person.paid ? person : null
}

function proofStatus(requestId) {
  const person = pendingTransfer(requestId)
  if (!person) return 'unavailable'
  return proofs.has(person) ? 'received' : 'empty'
}

function submitProof({ p_request, p_writer, p_ciphertext }) {
  // La comparaison avec l’empreinte de la clé configurée est couverte par les tests SQL.
  const person = pendingTransfer(p_request)
  if (!person || typeof p_writer !== 'string' || !/^[a-f0-9]{64}$/i.test(p_writer) ||
      typeof p_ciphertext !== 'string' || p_ciphertext.length < 64 || p_ciphertext.length > 300000 ||
      p_ciphertext.length % 4 !== 0 || !/^[A-Za-z0-9+/]+={0,2}$/.test(p_ciphertext)) return 'unavailable'
  if (proofs.has(person)) return 'received'
  proofs.set(person, p_ciphertext)
  return 'saved'
}

function manage(params) {
  const workshop = findWorkshop(params.p_id)
  if (!workshop) return 'invalid'
  if (params.p_action === 'release') {
    const entry = [...workshop.bookings].find(([, person]) => person.id === params.p_booking)
    if (!entry) return 'invalid'
    proofs.delete(entry[1])
    workshop.bookings.delete(entry[0])
  } else if (params.p_action === 'open' || params.p_action === 'close') {
    if (params.p_action === 'open' && conflicts([workshop])) return 'conflict'
    workshop.closed = params.p_action === 'close'
    if (!workshop.closed) workshop.draft = false
  } else return 'invalid'
  return 'updated'
}

function markPaid(params) {
  const workshop = findWorkshop(params.p_id)
  if (!workshop) return 'invalid'
  const person = [...workshop.bookings.values()].find(person => person.id === params.p_booking)
  if (!person) return 'invalid'
  person.paid = true
  proofs.delete(person)
  paypalProfiles.delete(person)
  return 'updated'
}

async function serve(request, response) {
  const { pathname } = new URL(request.url, origin)
  const reply = (value, status = 200) => {
    response.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
    response.end(JSON.stringify(value))
  }
  const denied = () => reply({ code: '42501', message: 'Accès local refusé.' }, 403)
  const post = request.method === 'POST'
  if (pathname === '/reset' && post && request.headers['x-studio-test'] === 'reservation') {
    workshops = []
    signedIn = false
    bank = emptyBank()
    paypal = { handle: null, revision: crypto.randomUUID() }
    return reply({ fixture: 'studio-reservation' })
  }
  if (request.headers.apikey !== env.STUDIO_SUPABASE_PUBLISHABLE_KEY) return denied()
  const admin = signedIn && request.headers.authorization === 'Bearer local-studio-session'
  if (request.method === 'GET' && pathname === '/auth/v1/user') return admin ? reply(user) : denied()
  if (request.method === 'GET' && pathname === '/rest/v1/studio_contact_settings') return reply(contact)
  if (!post) return denied()

  const limit = pathname === '/rest/v1/rpc/studio_submit_proof' ? 301000 : 10000
  let body = ''
  for await (const chunk of request) {
    body += chunk
    if (body.length > limit) throw new RangeError('Corps de test trop long.')
  }
  const params = JSON.parse(body || '{}')
  if (pathname === '/auth/v1/token') {
    if (params.email !== user.email || params.password !== 'atelier-local-essai') return denied()
    signedIn = true
    return reply({ user, access_token: 'local-studio-session', token_type: 'bearer', refresh_token: 'local-only', expires_in: 3600 })
  }
  if (pathname === '/auth/v1/logout') {
    if (!admin) return denied()
    signedIn = false
    response.writeHead(204).end()
    return
  }
  if (pathname === '/rest/v1/rpc/studio_is_contact_admin') return reply(admin)
  if (params.p_scope !== 'preview') return denied()
  if (pathname === '/rest/v1/rpc/studio_member_profile' && admin) return reply(null)
  if (pathname === '/rest/v1/rpc/studio_message_unread' && admin) return reply(0)
  if (pathname === '/rest/v1/rpc/studio_bank_enabled') return reply(Boolean(bank.iban))
  if (pathname === '/rest/v1/rpc/studio_bank_details') return reply(bankDetails(params))
  if (pathname === '/rest/v1/rpc/studio_paypal_enabled') return reply(Boolean(paypal.handle))
  if (pathname === '/rest/v1/rpc/studio_paypal_details') {
    const booking = workshops.find(slot => slot.bookings.has(params.p_request))?.bookings.get(params.p_request)
    return reply(paypalProfiles.get(booking) ?? null)
  }
  if (pathname === '/rest/v1/rpc/studio_workshops') {
    return reply(workshops.filter(slot => !slot.closed && Date.parse(slot.starts_at) > Date.now())
      .map(({ closed, draft, bookings, ...slot }) => ({ ...slot, remaining: slot.capacity - bookings.size })))
  }
  if (pathname === '/rest/v1/rpc/studio_reserve_with_payment') return reply(reserve(params))
  if (pathname === '/rest/v1/rpc/studio_ticket') return reply(ticket(params))
  if (pathname === '/rest/v1/rpc/studio_proof_status') return reply(proofStatus(params.p_request))
  if (pathname === '/rest/v1/rpc/studio_submit_proof') return reply(submitProof(params))
  if (!admin) return denied()
  if (pathname === '/rest/v1/rpc/studio_admin_proofs') {
    return reply(workshops.flatMap(slot => [...slot.bookings.values()]
      .filter(person => proofs.has(person)).map(person => person.id)))
  }
  if (pathname === '/rest/v1/rpc/studio_admin_proof') {
    const slot = findWorkshop(params.p_id)
    if (slot) {
      for (const [requestId, person] of slot.bookings) {
        if (person.id !== params.p_booking || !proofs.has(person)) continue
        const digest = createHash('sha256').update(requestId.toLowerCase()).digest('hex')
        return reply(digest + ':' + proofs.get(person))
      }
    }
    return reply(null)
  }
  if (pathname === '/rest/v1/rpc/studio_admin_paypal') return reply(paypal)
  if (pathname === '/rest/v1/rpc/studio_save_paypal') {
    if (params.p_revision !== paypal.revision) return reply(false)
    if (params.p_handle !== null && !/^[a-z0-9]{1,20}$/i.test(params.p_handle)) return denied()
    paypal = { handle: params.p_handle, revision: crypto.randomUUID() }
    return reply(true)
  }
  if (pathname === '/rest/v1/rpc/studio_admin_bank') return reply(bank)
  if (pathname === '/rest/v1/rpc/studio_save_bank') {
    if (params.p_revision !== bank.revision) return reply(false)
    bank = { beneficiary: params.p_beneficiary, iban: params.p_iban, revision: crypto.randomUUID() }
    return reply(true)
  }
  if (pathname === '/rest/v1/rpc/studio_series_summary') return reply(seriesSummary(params.p_id))
  if (pathname === '/rest/v1/rpc/studio_manage_series') return reply(manageSeries(params))
  if (pathname === '/rest/v1/rpc/studio_delete_series') return reply(deleteSeries(params))
  if (pathname === '/rest/v1/rpc/studio_admin_ticket') {
    const workshop = findWorkshop(params.p_id)
    if (!workshop) return reply(null)
    const match = [...workshop.bookings].find(([, item]) => item.id === params.p_booking &&
      (item.paid || item.payment === 'sur_place' || workshop.price_cents === 0))
    return reply(match?.[0] ?? null)
  }
  if (pathname === '/rest/v1/rpc/studio_admin_workshops') {
    return reply(workshops.map(slot => ({ ...slot, bookings: [...slot.bookings.values()] })))
  }
  if (pathname === '/rest/v1/rpc/studio_create_course') {
    if (!params.p_details || !params.p_slots) return reply('invalid')
    return reply(createWorkshop(params))
  }
  if (pathname === '/rest/v1/rpc/studio_create_schedule' || pathname === '/rest/v1/rpc/studio_create_series' ||
      pathname === '/rest/v1/rpc/studio_create_workshop') return reply(createWorkshop(params))
  if (pathname === '/rest/v1/rpc/studio_mark_paid') return reply(markPaid(params))
  if (pathname === '/rest/v1/rpc/studio_manage_workshop') return reply(manage(params))
  console.error('[studio-api.mjs > serve] Route non simulée, chemin reçu', pathname)
  reply({ message: 'Route de test inconnue.' }, 404)
}

createServer((request, response) => {
  serve(request, response).catch(error => {
    console.error('[studio-api.mjs > serve] Requête invalide, type reçu', error.name)
    response.writeHead(400).end()
  })
}).listen(37391, '127.0.0.1', () => console.log('Simulation des séances prête sur', origin))
