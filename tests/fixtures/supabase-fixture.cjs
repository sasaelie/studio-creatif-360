'use strict'

const http = require('node:http')
const { randomUUID, randomBytes, createHmac } = require('node:crypto')

const host = '127.0.0.1'
const port = 3388
const origin = 'http://' + host + ':' + port
const config = process.env
const adminEmails = (config.STUDIO_ADMIN_EMAILS || config.STUDIO_ADMIN_EMAIL || '').split(',').map(value => value.trim().toLowerCase())
if (config.STUDIO_TEST_ADMIN_LOCAL !== '1' || config.STUDIO_SUPABASE_URL !== origin ||
    config.STUDIO_SUPABASE_PUBLISHABLE_KEY !== 'sb_publishable_studio_qa_local' ||
    !adminEmails.every(email => email.endsWith('@example.test')) || !config.STUDIO_TEST_ADMIN_PASSWORD) {
  throw new Error('Une configuration Supabase factice et locale est nécessaire.')
}

const signingKey = randomBytes(32)
const sessions = new Map()
let inviteUsed = false
let memberUsed = false
const workshops = ['adultes', 'enfants'].map((audience, i) => ({
  id: randomUUID(), title: 'Création en tissu', starts_at: new Date(Date.now() + (3+i)*86400000).toISOString(),
  minutes: 120, audience, remaining: 5, capacity: 5, price_cents: 2000, payments: ['sur_place'],
}))
const records = new Map()
const interests = new Map()
const interestProjects = new Set(['anniversaire', 'kimono', 'training', 'djellaba'])
const uuid4 = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i
for (const scope of ['production', 'preview']) {
  records.set(scope, { email: 'contact@example.test', whatsapp: '', note: '', revision: randomUUID() })
}
function identity(email) {
  return {
    id: randomUUID(), role: 'authenticated', aud: 'authenticated', email,
    email_confirmed_at: new Date().toISOString(), app_metadata: { provider: 'email', providers: ['email'] },
    user_metadata: {}, identities: [], created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
  }
}

// Cet élève conserve sa réservation quel que soit l’ordre des autres parcours.
const pupil = {
  user: identity('eleve@example.test'), password: 'eleve-du-simulateur', admin: false,
  profile: { first: 'Lina', last: 'Exemple' },
  bookings: [{ ...workshops[0], payment: 'sur_place', paid: false, request: randomUUID(), first: 'Lina' }],
}

// Une identité vérifiée chez le fournisseur n’accorde pas à elle seule les droits du Studio.
const accounts = [
  { user: identity(adminEmails[0]), password: config.STUDIO_TEST_ADMIN_PASSWORD, admin: true },
  { user: identity('admin2@example.test'), password: 'deuxieme-atelier-local', admin: true },
  { user: identity('visiteur@example.test'), password: 'visiteur-local', admin: false },
  pupil,
]

function openSession(account) {
  const { user } = account
  const iat = Math.floor(Date.now() / 1000)
  const exp = iat + 3600
  const encode = object => Buffer.from(JSON.stringify(object)).toString('base64url')
  const unsigned = encode({ alg: 'HS256', typ: 'JWT' }) + '.' + encode({
    sub: user.id, aud: user.aud, role: user.role, email: user.email,
    session_id: randomUUID(), iat, exp, iss: origin + '/auth/v1',
  })
  const token = unsigned + '.' + createHmac('sha256', signingKey).update(unsigned).digest('base64url')
  sessions.set(token, { account, exp })
  return { access_token: token, token_type: 'bearer', refresh_token: randomUUID(), expires_in: 3600, expires_at: exp, user }
}

function json(response, status, value) {
  response.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store' })
  response.end(value === undefined ? undefined : JSON.stringify(value))
}

async function body(request) {
  let text = ''
  for await (const chunk of request) {
    text += chunk
    if (text.length > 10000) throw new Error('Corps de requête trop long.')
  }
  return JSON.parse(text || '{}')
}

async function serve(request, response) {
  const url = new URL(request.url, origin)
  const path = url.pathname
  if (path === '/health' && request.method === 'GET') return json(response, 200, { fixture: 'studio-admin-supabase' })
  if (request.headers.apikey !== config.STUDIO_SUPABASE_PUBLISHABLE_KEY) {
    return json(response, 401, { message: 'Clé locale requise.' })
  }
  if (path === '/test/expire-pupil' && request.method === 'POST') {
    for (const session of sessions.values()) {
      if (session.account === pupil) session.exp = 0
    }
    return json(response, 204)
  }
  const token = (request.headers.authorization || '').replace(/^Bearer /, '')
  const session = sessions.get(token)
  const current = session && session.exp > Date.now() / 1000 ? session.account : undefined
  const admin = current?.admin === true
  if (path === '/auth/v1/verify' && request.method === 'POST') {
    const form = await body(request)
    if (form.type === 'invite' && !memberUsed && form.token_hash === 'membre-fictif-' + '0'.repeat(32)) {
      memberUsed = true
      return json(response, 200, openSession(accounts[2]))
    }
    if (inviteUsed || form.type !== 'invite' || form.token_hash !== 'invitation-fictive-' + '0'.repeat(32)) {
      return json(response, 403, { code: 'otp_expired', message: 'Lien invalide.' })
    }
    inviteUsed = true
    return json(response, 200, openSession(accounts[1]))
  }
  if (path === '/auth/v1/user' && request.method === 'PUT' && current) {
    const { password } = await body(request)
    if (password === 'refus-du-simulateur') return json(response, 422, { message: 'Mot de passe refusé.' })
    current.password = password
    return json(response, 200, current.user)
  }
  if (path === '/auth/v1/token' && request.method === 'POST' && url.searchParams.get('grant_type') === 'password') {
    const form = await body(request)
    const account = accounts.find(item => item.user.email === form.email && item.password === form.password)
    if (!account) {
      return json(response, 400, { code: 'invalid_credentials', message: 'Invalid login credentials' })
    }
    return json(response, 200, openSession(account))
  }
  if (path === '/auth/v1/user' && request.method === 'GET') {
    return json(response, current ? 200 : 401, current ? current.user : { message: 'Session absente.' })
  }
  if (path === '/auth/v1/logout' && request.method === 'POST') {
    if (!current) return json(response, 401, { message: 'Session absente.' })
    sessions.delete(token)
    return json(response, 204)
  }
  if (path === '/rest/v1/rpc/studio_is_contact_admin' && request.method === 'POST') {
    return json(response, 200, admin)
  }
  if (path === '/rest/v1/rpc/studio_record_interest' && request.method === 'POST') {
    const { p_scope: scope, p_project: project, p_entry_id: entry } = await body(request)
    if (scope !== 'preview') return json(response, 403, { message: 'Périmètre de test absent.' })
    if (!interestProjects.has(project) || typeof entry !== 'string' || !uuid4.test(entry)) {
      return json(response, 400, { message: 'Projet ou identifiant invalide.' })
    }
    if (!interests.has(scope)) interests.set(scope, new Map())
    const projects = interests.get(scope)
    if (!projects.has(project)) projects.set(project, new Set())
    projects.get(project).add(entry.toLowerCase())
    return json(response, 200, true)
  }
  if (path === '/rest/v1/rpc/studio_interest_totals' && request.method === 'POST') {
    const { p_scope: scope } = await body(request)
    if (!admin || scope !== 'preview') return json(response, 403, { code: '42501', message: 'Accès refusé.' })
    const totals = Array.from(interests.get(scope) || [], ([project, entries]) => ({ project, total: entries.size }))
    return json(response, 200, totals)
  }
  if (path === '/rest/v1/rpc/studio_message_unread') return json(response, 200, 0)
  if (!current && path === '/rest/v1/rpc/studio_member_profile') return json(response, 401, { message: 'Session expirée.' })
  if (path === '/rest/v1/rpc/studio_workshops') return json(response, 200, workshops)
  if (['studio_bank_enabled','studio_paypal_enabled'].includes(path.split('/').pop())) return json(response,200,false)
  if (path === '/rest/v1/rpc/studio_ticket') {
    const { p_request } = await body(request)
    const ticket = accounts.flatMap(account => account.bookings ?? []).find(entry => entry.request === p_request)
    return json(response, 200, ticket ?? null)
  }
  if (current && path.startsWith('/rest/v1/rpc/')) {
    const params = await body(request)
    if (params.p_scope !== 'preview') return json(response, 403, {})
    if (path.endsWith('/studio_member_profile')) {
      const { id, email } = current.user
      return json(response, 200, current.profile ? { ...current.profile, id, email } : null)
    }
    if (path.endsWith('/studio_save_member')) {
      const creating = current.profile === undefined
      if (params.p_adult !== creating) return json(response, 200, false)
      current.profile = { first: params.p_first, last: params.p_last }
      return json(response, 200, true)
    }
    if (path.endsWith('/studio_reserve_with_payment')) {
      const session = workshops.find(slot => slot.id === params.p_id)
      if (!session || params.p_email !== current.user.email) return json(response,200,'invalid')
      current.bookings ??= []
      current.bookings.push({ ...session, payment: params.p_payment, paid: false, request: params.p_request, first: params.p_first })
      return json(response,200,'booked')
    }
    if (path.endsWith('/studio_member_bookings')) return json(response, 200, current.bookings ?? [])
  }
  if (path === '/rest/v1/studio_contact_settings') {
    const scope = url.searchParams.get('scope')?.replace(/^eq\./, '')
    const record = records.get(scope)
    if (!record) return json(response, 404, { message: 'Périmètre de test absent.' })
    if (request.method === 'GET') {
      const single = String(request.headers.accept).includes('application/vnd.pgrst.object')
      return json(response, 200, single ? record : [record])
    }
    if (request.method === 'PATCH') {
      if (!admin) return json(response, 403, { code: '42501', message: 'Session administrateur requise.' })
      const updates = await body(request)
      const expected = url.searchParams.get('revision')
      if (expected !== 'eq.' + records.get(scope).revision) return json(response, 200, [])
      const revision = randomUUID()
      records.set(scope, { email: updates.email, whatsapp: updates.whatsapp, note: updates.note, revision })
      return json(response, 200, [{ revision }])
    }
  }
  console.error('[supabase-fixture.cjs > serve] Route inconnue :', request.method, path)
  return json(response, 404, { message: 'Route de fixture absente.' })
}

http.createServer((request, response) => {
  serve(request, response).catch(error => {
    console.error('[supabase-fixture.cjs > serve] Requête invalide :', error.message)
    json(response, 400, { message: 'Requête locale invalide.' })
  })
}).listen(port, host, () => console.log('Fixture Supabase prête sur ' + origin))
