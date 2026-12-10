'use strict'

const http = require('node:http')
const { randomUUID, randomBytes, createHmac } = require('node:crypto')

const host = '127.0.0.1'
const port = 3388
const origin = 'http://' + host + ':' + port
const config = process.env
if (config.STUDIO_TEST_ADMIN_LOCAL !== '1' || config.STUDIO_SUPABASE_URL !== origin ||
    config.STUDIO_SUPABASE_PUBLISHABLE_KEY !== 'sb_publishable_studio_qa_local' ||
    !config.STUDIO_ADMIN_EMAIL?.endsWith('@example.test') || !config.STUDIO_TEST_ADMIN_PASSWORD) {
  throw new Error('Une configuration Supabase factice et locale est nécessaire.')
}

const signingKey = randomBytes(32)
const sessions = new Map()
const records = new Map()
for (const scope of ['production', 'preview']) {
  records.set(scope, { email: 'contact@example.test', whatsapp: '', note: '', revision: randomUUID() })
}
const user = {
  id: randomUUID(), role: 'authenticated', aud: 'authenticated', email: config.STUDIO_ADMIN_EMAIL,
  email_confirmed_at: new Date().toISOString(), app_metadata: { provider: 'email', providers: ['email'] },
  user_metadata: {}, identities: [], created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
}

function openSession() {
  const iat = Math.floor(Date.now() / 1000)
  const exp = iat + 3600
  const encode = object => Buffer.from(JSON.stringify(object)).toString('base64url')
  const unsigned = encode({ alg: 'HS256', typ: 'JWT' }) + '.' + encode({
    sub: user.id, aud: user.aud, role: user.role, email: user.email,
    session_id: randomUUID(), iat, exp, iss: origin + '/auth/v1',
  })
  const token = unsigned + '.' + createHmac('sha256', signingKey).update(unsigned).digest('base64url')
  sessions.set(token, exp)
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
  const token = (request.headers.authorization || '').replace(/^Bearer /, '')
  const admin = (sessions.get(token) || 0) > Date.now() / 1000
  if (path === '/auth/v1/token' && request.method === 'POST' && url.searchParams.get('grant_type') === 'password') {
    const form = await body(request)
    if (form.email !== user.email || form.password !== config.STUDIO_TEST_ADMIN_PASSWORD) {
      return json(response, 400, { code: 'invalid_credentials', message: 'Invalid login credentials' })
    }
    return json(response, 200, openSession())
  }
  if (path === '/auth/v1/user' && request.method === 'GET') {
    return json(response, admin ? 200 : 401, admin ? user : { message: 'Session absente.' })
  }
  if (path === '/auth/v1/logout' && request.method === 'POST') {
    if (!admin) return json(response, 401, { message: 'Session absente.' })
    sessions.delete(token)
    return json(response, 204)
  }
  if (path === '/rest/v1/rpc/studio_is_contact_admin' && request.method === 'POST') {
    return json(response, 200, admin)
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
