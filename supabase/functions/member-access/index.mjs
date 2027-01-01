// Le serveur Next envoie les e-mails via Resend. Il n'obtient aucun droit
// d'administration de Supabase. Seule l'API Auth crée les liens à usage unique.
import { createClient } from 'npm:@supabase/supabase-js@2.120.0'

const client = createClient(Deno.env.get('SUPABASE_URL'), Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'), {
  auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
})
const reply = (status, data = {}) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } })

Deno.serve(async req => {
  const credential = req.headers.get('authorization')?.match(/^Bearer ([0-9a-f]{64})$/)?.[1]
  if (!credential || req.method !== 'POST') return reply(403)
  try {
    const { email, source, reset } = await req.json()
    if (typeof email !== 'string' || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
      || typeof reset !== 'boolean' || typeof source !== 'string' || !/^[a-f0-9]{64}$/.test(source)) return reply(400)
    const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(credential))
    const digest = Array.from(new Uint8Array(bytes), x => x.toString(16).padStart(2, '0')).join('')
    const { data: type, error } = await client.rpc('studio_member_mail', {
      p_digest: digest, p_email: email, p_source: source, p_reset: reset,
    })
    if (error) return reply(503)
    if (type === 'skip') return reply(200, { skip: true })
    if (type !== 'invite' && type !== 'recovery') return reply(403)
    const { data, error: issue } = await client.auth.admin.generateLink({ type, email })
    if (issue || data.user?.email?.toLowerCase() !== email || !data.properties?.hashed_token) return reply(503)
    return reply(200, { type, token: data.properties.hashed_token })
  } catch {
    return reply(503)
  }
})
