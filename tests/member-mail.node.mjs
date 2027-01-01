// Exécuter avec Node 24, sans accès à Supabase ni envoi réel.
import { registerHooks } from 'node:module'
import { strict as assert } from 'node:assert'
import { beforeEach, test } from 'node:test'

const mocks = new Map([
  ['server-only', ''],
  ['next/headers', "export const headers = () => new Headers({'x-vercel-forwarded-for':'192.0.2.1'})"],
  ['./studio-supabase', 'export const studioConfigured = () => true'],
])
const hooks = registerHooks({
  resolve(specifier, context, next) {
    if (mocks.has(specifier)) return { shortCircuit: true, url: 'data:text/javascript,' + encodeURIComponent(mocks.get(specifier)) }
    if (specifier === '@/data/site') specifier = '../data/site.ts'
    if (specifier === './studio-scope') specifier += '.ts'
    return next(specifier, context)
  },
})
const { requestMemberMail } = await import('../lib/member-mail.ts')
hooks.deregister()

const recipient = 'participant@example.test'
const token = 'b'.repeat(64)
const calls = []
let response
beforeEach(() => {
  Object.assign(process.env, {
    VERCEL_ENV: 'production', VERCEL_TARGET_ENV: 'production', RESEND_API_KEY: 'test-resend',
    STUDIO_MEMBER_MAIL_KEY: 'test-service', STUDIO_SUPABASE_URL: 'https://local.example.test',
    STUDIO_E2E: '0', STUDIO_DEMO: '0',
  })
  calls.length = 0
  response = undefined
  globalThis.fetch = async (url, init) => {
    const body = JSON.parse(init.body)
    calls.push({url: String(url), headers: init.headers, body})
    if (calls.length > 1) return Response.json({ id: 'test' })
    return response ?? Response.json({ type: body.reset ? 'recovery' : 'invite', token })
  }
})
for (const reset of [false, true]) {
  const type = reset ? 'recovery' : 'invite'
  test('le lien ' + type + ' reste dans le fragment et cible uniquement le membre', async () => {
    assert.equal(await requestMemberMail(recipient,reset), true)
    assert.equal(calls.length, 2)
    const [access, mail] = calls
    assert.equal(access.url,'https://local.example.test/functions/v1/member-access')
    assert.equal(access.headers.Authorization,'Bearer test-service')
    assert.match(access.body.source,/^[a-f0-9]{64}$/)
    assert.deepEqual(access.body,{ email: recipient, reset, source: access.body.source })
    assert.equal(mail.url,'https://api.resend.com/emails')
    assert.equal(mail.headers.Authorization,'Bearer test-resend')
    assert.deepEqual(mail.body.to,[recipient])
    assert.equal(mail.body.from,'StudioCreatif360 <reservations@studiocreatif360.be>')
    const link = 'https://www.studiocreatif360.be/espace/activer#' + type + '=' + token
    assert.ok(mail.body.text.includes(link))
    assert.ok(mail.body.html.includes('href="' + link + '"'))
    assert.doesNotMatch(JSON.stringify(mail.body),/test-service|test-resend|192\.0\.2\.1/)
  })
}

test('aucun envoi en aperçu, après refus ou pour un lien non conforme', async () => {
  process.env.VERCEL_ENV = 'preview'
  assert.equal(await requestMemberMail(recipient,false),false)
  assert.equal(calls.length,0)
  process.env.VERCEL_ENV = 'production'
  for (const [result, expected] of [[Response.json({skip:true}),true], [new Response(null,{status:403}),false],
    [Response.json({type:'recovery',token}),false], [Response.json({type:'invite',token:'court'}),false]]) {
    calls.length = 0
    response = result
    assert.equal(await requestMemberMail(recipient,false),expected)
    assert.equal(calls.length,1)
  }
})
