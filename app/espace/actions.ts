'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { loginAdmin } from '@/lib/admin-session'
import { validEmail } from '@/lib/registration-input'
import { endSession, memberSession, requireMember, reservedAddress, saveSession } from '@/lib/member-session'
import { requestMemberMail } from '@/lib/member-mail'
import { studioClient, studioConfigured } from '@/lib/studio-supabase'
import { studioScope } from '@/lib/studio-scope'
import { validRequest } from '@/lib/ticket'

const unavailable = 'L’espace est momentanément indisponible. Réessayez dans quelques instants.'
const denied = 'Connexion impossible. Vérifiez vos identifiants et la confirmation de votre adresse.'
const sent = 'Si cette adresse est éligible, un lien vous sera envoyé. Vérifiez aussi vos courriers indésirables.'
function field(form: FormData, key: string, max = 100) {
  const [value, ...rest] = form.getAll(key)
  return !rest.length && typeof value === 'string' && value.length <= max && !/[\x00-\x1f\x7f-\x9f]/.test(value) ? value : ''
}
function names(form: FormData) {
  const first = field(form, 'first').trim().replace(/\s+/g, ' ')
  const last = field(form, 'last').trim().replace(/\s+/g, ' ')
  return first && last && !/[<>]/.test(first + last) ? { first, last } : null
}
async function saveProfile(token: string, person: { first: string; last: string }, adult: boolean) {
  const { data, error } = await studioClient(token).rpc('studio_save_member', {
    p_scope: studioScope(), p_first: person.first, p_last: person.last, p_adult: adult,
  })
  return !error && data === true
}

export async function identify(_previous: string, form: FormData) {
  const mode = field(form,'mode')
  const email = field(form,'email',254).trim().toLowerCase()
  if (!validEmail(email)) return 'Indiquez une adresse e-mail valide.'
  if (!studioConfigured()) return unavailable
  try {
    if (mode === 'signup' || mode === 'reset') {
      if (field(form,'website') || reservedAddress(email)) return sent
      return await requestMemberMail(email, mode === 'reset') ? sent : 'Envoi indisponible. Réessayez dans quelques instants.'
    }
    const password = field(form, 'password', 512)
    if (mode !== 'login' || !password) return denied
    if (reservedAddress(email)) {
      if (!await loginAdmin(email, password)) return denied
    } else {
      const { data, error } = await studioClient().auth.signInWithPassword({ email, password })
      if (error || !data.session || !data.user?.email_confirmed_at || data.user.is_anonymous ||
          data.user.email?.toLowerCase() !== email || !await saveSession(data.session)) return denied
    }
  } catch { return unavailable }
  redirect('/espace')
}

export async function finishAccess(_previous: string, form: FormData) {
  const type = field(form,'type')
  const token = field(form,'token',160)
  const password = field(form,'password',72)
  const person = names(form)
  const retry = 'Ce lien est expiré ou a déjà servi. Demandez un nouveau lien.'
  if ((type !== 'invite' && type !== 'recovery') || !/^[a-zA-Z0-9_-]{32,160}$/.test(token)) return retry
  if (type === 'invite' && (!person || field(form,'adult') !== 'yes')) return 'Vérifiez votre nom et votre accord.'
  if (password.trim().length < 12 || Buffer.byteLength(password) > 72) return 'Choisissez au moins 12 caractères, dans la limite de 72 octets.'
  if (password !== field(form,'confirmation',72)) return 'Les mots de passe doivent être identiques.'
  try {
    const client = studioClient()
    const { data, error } = await client.auth.verifyOtp({ type, token_hash: token })
    if (error || !data.session || !data.user?.email_confirmed_at || !data.user.email || reservedAddress(data.user.email)) return retry
    const check = await studioClient(data.session.access_token).rpc('studio_is_contact_admin')
    if (check.error || check.data !== false) return unavailable
    const result = await client.auth.updateUser({ password })
    if (result.error) return 'Le mot de passe n’a pas pu être enregistré. Demandez un lien « Mot de passe oublié » et choisissez une autre phrase.'
    if (!await saveSession(data.session)) return 'Mot de passe enregistré. Reconnectez-vous pour continuer.'
    if (type === 'invite' && person) await saveProfile(data.session.access_token, person, true)
  } catch { return unavailable }
  redirect('/espace')
}

export async function updateProfile(_previous: string, form: FormData) {
  const person = names(form)
  if (!person) return 'Vérifiez votre prénom et votre nom.'
  const session = await memberSession()
  if (!session) redirect('/espace')
  if (!session.profile && field(form,'adult') !== 'yes') return 'Confirmez votre majorité et votre accord.'
  try {
    if (!await saveProfile(session.token,person,!session.profile)) return unavailable
  } catch { return unavailable }
  revalidatePath('/espace','layout')
  if (!session.profile) redirect('/espace')
  return 'Vos coordonnées ont été mises à jour.'
}

export async function signOut() {
  try { await endSession() } catch { console.warn('[espace/actions.ts > signOut] Session locale fermée, service distant indisponible.') }
  redirect('/espace')
}

export async function claimBooking(_previous: string, form: FormData) {
  const { token } = await requireMember()
  const link = field(form,'link',512).trim()
  const request = link.split('#').at(-1) ?? ''
  if (!validRequest(request)) return 'Copiez le lien complet reçu dans votre e-mail de réservation.'
  const { data, error } = await studioClient(token).rpc('studio_claim_registration', { p_scope: studioScope(), p_request: request })
  if (error || data !== true) return 'Vérifiez le lien et l’adresse utilisée lors de la réservation.'
  revalidatePath('/espace/reservations')
  return 'La réservation est dans votre espace.'
}
