import 'server-only'
import { createHmac, randomUUID } from 'node:crypto'
import { headers } from 'next/headers'
import { site } from '@/data/site'
import { studioScope } from './studio-scope'
import { studioConfigured } from './studio-supabase'

export async function requestMemberMail(email: string, reset: boolean) {
  const key = process.env.STUDIO_MEMBER_MAIL_KEY
  const api = process.env.RESEND_API_KEY
  if (!studioConfigured() || studioScope() !== 'production' || !key || !api || process.env.STUDIO_DEMO === '1' ||
    process.env.STUDIO_E2E === '1') return false
  // Une empreinte uniquement pour la limitation des demandes, sans adresse IP en base.
  const source = createHmac('sha256', key).update((await headers()).get('x-vercel-forwarded-for')?.split(',')[0] || 'site').digest('hex')
  const response = await fetch(new URL('/functions/v1/member-access', process.env.STUDIO_SUPABASE_URL), {
    method: 'POST', cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(9000),
    headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, source, reset }),
  })
  if (!response.ok) return false
  const data = await response.json()
  if (data.skip === true) return true
  const type = reset ? 'recovery' : 'invite'
  if (data.type !== type || typeof data.token !== 'string' || !/^[a-zA-Z0-9_-]{32,160}$/.test(data.token)) return false
  const url = site.origin + '/espace/activer#' + type + '=' + data.token
  const label = reset ? 'Choisir un nouveau mot de passe' : 'Créer mon espace'
  const intro = reset ? 'Vous avez demandé à changer votre mot de passe.' :
    'Bienvenue au Studio ! Validez votre adresse pour retrouver vos ateliers et vos réservations au même endroit.'
  const note = 'Ce lien est personnel et à usage unique. S’il a expiré, demandez un nouveau lien dans « Mon espace ». Si vous n’êtes pas à l’origine de cette demande, ignorez ce message.'
  const sent = await fetch('https://api.resend.com/emails', {
    method: 'POST', cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(6000),
    headers: { Authorization: 'Bearer ' + api, 'Content-Type': 'application/json', 'Idempotency-Key': 'membre/' + randomUUID() },
    body: JSON.stringify({
      from: 'StudioCreatif360 <reservations@studiocreatif360.be>', to: [email],
      subject: reset ? 'StudioCreatif360 – Changer votre mot de passe' : 'StudioCreatif360 – Confirmez votre adresse e-mail',
      text: [intro, label, url, note, 'L’équipe du Studio'].join('\n\n'),
      html: '<div lang="fr" style="max-width:520px;margin:auto;padding:28px;background:#fcf4f6;color:#302939;font:17px/1.6 sans-serif">' +
        '<strong>StudioCreatif360</strong><p>' + intro + '</p><p><a style="display:inline-block;padding:14px 20px;border-radius:28px;background:#204d40;color:white" href="' +
        url + '">' + label + '</a></p><p>' + note + '</p>L’équipe du Studio</div>',
    }),
  })
  return sent.ok && Boolean((await sent.json()).id)
}
