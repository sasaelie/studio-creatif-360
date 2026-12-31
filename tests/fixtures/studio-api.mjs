import { createServer } from 'node:http'

const origin = 'http://127.0.0.1:37391'
const env = process.env
if (env.STUDIO_E2E !== '1' || env.STUDIO_SUPABASE_URL !== origin ||
    env.STUDIO_SUPABASE_PUBLISHABLE_KEY !== 'studio-local-publishable' ||
    env.STUDIO_ADMIN_EMAIL !== 'admin@example.test' || env.VERCEL_ENV === 'production') {
  throw new Error('[studio-api.mjs > démarrage] Configuration locale fictive requise.')
}

// La saisie administrateur correspond à l’heure de Bruxelles, quel que soit le fuseau de la machine.
process.env.TZ = 'Europe/Brussels'
const user = {
  id: '00000000-0000-4000-8000-000000000001', email: env.STUDIO_ADMIN_EMAIL,
  email_confirmed_at: new Date().toISOString(), is_anonymous: false,
}
const contact = {
  email: 'contact-ateliers@example.test', whatsapp: '', note: '',
  revision: '00000000-0000-4000-8000-000000000002',
}
let workshop
let additional = []
let signedIn = false

function createWorkshop(params) {
  if (workshop) return 'conflict'
  const payments = params.p_payments ?? ['sur_place']
  workshop = {
    id: '00000000-0000-4000-8000-000000000003',
    title: params.p_title, audience: params.p_audience,
    starts_at: new Date(params.p_start_local).toISOString(),
    minutes: params.p_minutes, capacity: params.p_capacity,
    price_cents: params.p_price_cents, closed: params.p_closed ?? false, payments, bookings: new Map(),
  }
  return 'created'
}

function publicList() {
  if (!workshop || workshop.closed) return []
  const { id, title, audience, starts_at, minutes, capacity, price_cents, payments, bookings } = workshop
  return [{ id, title, audience, starts_at, minutes, capacity, price_cents, payments, remaining: capacity - bookings.size }]
}

function createSchedule(params) {
  if (!Array.isArray(params.p_slots) || params.p_slots.length === 0 || !params.p_payments?.length) return 'invalid'
  additional = params.p_slots.map(slot => ({
    id: crypto.randomUUID(), title: params.p_title, audience: params.p_audience,
    starts_at: new Date(slot.date + 'T' + slot.time).toISOString(),
    minutes: slot.minutes, capacity: params.p_capacity, price_cents: params.p_price_cents,
    closed: params.p_closed, payments: params.p_payments, bookings: [],
  }))
  return 'created'
}

// Les garanties de concurrence sont testées en SQL.
function reserve(params) {
  if (!workshop || params.p_id !== workshop.id || workshop.closed) return 'closed'
  if (workshop.bookings.size >= workshop.capacity) return 'full'
  const minor = workshop.audience === 'enfants'
  if (!params.p_request || params.p_privacy !== true || params.p_minor !== minor ||
      (minor ? params.p_parental !== true || !params.p_guardian : params.p_guardian !== null) ||
      !params.p_first || !params.p_last ||
      !params.p_email || params.p_phone !== '' || !workshop.payments.includes(params.p_payment)) return 'invalid'
  workshop.bookings.set(params.p_request, {
    id: crypto.randomUUID(),
    first_name: params.p_first, last_name: params.p_last,
    email: params.p_email, phone: params.p_phone, guardian: params.p_guardian,
    payment: params.p_payment, paid: false, reference: 'SC-' + params.p_request.slice(0, 8).toUpperCase(),
  })
  return 'booked'
}

function ticket(params) {
  const booking = workshop?.bookings.get(params.p_request)
  if (!booking) return null
  const { title, audience, starts_at, minutes, price_cents } = workshop
  return { title, audience, starts_at, minutes, price_cents, payment: booking.payment, paid: booking.paid }
}

function manage(params) {
  if (!workshop || params.p_id !== workshop.id) return 'invalid'
  if (params.p_action === 'release') {
    const entry = [...workshop.bookings].find(([, person]) => person.id === params.p_booking)
    if (!entry) return 'invalid'
    workshop.bookings.delete(entry[0])
  } else if (params.p_action === 'open' || params.p_action === 'close') {
    workshop.closed = params.p_action === 'close'
  } else return 'invalid'
  return 'updated'
}

function markPaid(params) {
  if (!workshop || params.p_id !== workshop.id) return 'invalid'
  const person = [...workshop.bookings.values()].find(person => person.id === params.p_booking)
  if (!person) return 'invalid'
  person.paid = true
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
    workshop = undefined
    additional = []
    signedIn = false
    return reply({ fixture: 'studio-reservation' })
  }
  if (request.headers.apikey !== env.STUDIO_SUPABASE_PUBLISHABLE_KEY) return denied()
  const admin = signedIn && request.headers.authorization === 'Bearer local-studio-session'
  if (request.method === 'GET' && pathname === '/auth/v1/user') return admin ? reply(user) : denied()
  if (request.method === 'GET' && pathname === '/rest/v1/studio_contact_settings') return reply(contact)
  if (!post) return denied()

  let body = ''
  for await (const chunk of request) {
    body += chunk
    if (body.length > 10000) throw new RangeError('Corps de test trop long.')
  }
  const params = JSON.parse(body || '{}')
  if (pathname === '/auth/v1/token') {
    if (params.email !== user.email || params.password !== 'atelier-local-essai') return denied()
    signedIn = true
    return reply({ user, access_token: 'local-studio-session', token_type: 'bearer', refresh_token: 'local-only', expires_in: 3600 })
  }
  if (pathname === '/rest/v1/rpc/studio_is_contact_admin') return reply(admin)
  if (params.p_scope !== 'preview') return denied()
  if (pathname === '/rest/v1/rpc/studio_workshops') {
    const active = additional.filter(slot => !slot.closed)
      .map(({ closed, bookings, ...slot }) => ({ ...slot, remaining: slot.capacity }))
    return reply([...publicList(), ...active])
  }
  if (pathname === '/rest/v1/rpc/studio_reserve_with_payment') return reply(reserve(params))
  if (pathname === '/rest/v1/rpc/studio_ticket') return reply(ticket(params))
  if (!admin) return denied()
  if (pathname === '/rest/v1/rpc/studio_admin_ticket') {
    if (!workshop || params.p_id !== workshop.id) return reply(null)
    const match = [...workshop.bookings].find(([, item]) => item.id === params.p_booking &&
      (item.paid || item.payment === 'sur_place' || workshop.price_cents === 0))
    return reply(match?.[0] ?? null)
  }
  if (pathname === '/rest/v1/rpc/studio_admin_workshops') {
    return reply(workshop ? [{ ...workshop, bookings: [...workshop.bookings.values()] }, ...additional] : additional)
  }
  if (pathname === '/rest/v1/rpc/studio_create_schedule') return reply(createSchedule(params))
  if (pathname === '/rest/v1/rpc/studio_create_series') {
    // Cette simulation ne gère qu'une occurrence. Les séries sont contrôlées dans les tests SQL.
    return reply(params.p_count === 1 && params.p_payments?.length ? createWorkshop(params) : 'invalid')
  }
  if (pathname === '/rest/v1/rpc/studio_mark_paid') return reply(markPaid(params))
  if (pathname === '/rest/v1/rpc/studio_create_workshop') return reply(createWorkshop(params))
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
