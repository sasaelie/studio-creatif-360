import 'server-only'
import { cache } from 'react'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import type { Session } from '@supabase/supabase-js'
import { studioClient, studioConfigured } from './studio-supabase'
import { studioScope } from './studio-scope'
import { validEmail } from './registration-input'

const name = 'studio360-member'
const options = { path: '/', httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax' as const }
export type MemberProfile = { id: string; first: string; last: string; email: string }

export async function saveSession(session: Session) {
  const maxAge = Math.min(3600, (session.expires_at ?? 0) - Math.floor(Date.now() / 1000))
  if (!Number.isFinite(maxAge) || maxAge <= 0 || !session.access_token) return false
  const jar = await cookies()
  jar.set(name, session.access_token, { ...options, maxAge })
  return true
}

export async function endSession() {
  const jar = await cookies()
  const token = jar.get(name)?.value
  jar.set(name, '', { ...options, maxAge: 0 })
  if (token && studioConfigured()) {
    const { error } = await studioClient().auth.admin.signOut(token, 'local')
    if (error) console.warn('[member-session.ts > endSession] Fermeture à distance, statut reçu', error.status)
  }
}

export function reservedAddress(address: string) {
  const admins = process.env.STUDIO_ADMIN_EMAILS ?? process.env.STUDIO_ADMIN_EMAIL ?? ''
  return admins.split(',').some(value => value.trim().toLowerCase() === address.toLowerCase())
}

// Cache limité à la requête React. Ne jamais transmettre le jeton à un composant client.
export const memberSession = cache(async () => {
  const token = (await cookies()).get(name)?.value
  if (!token || !studioConfigured()) return null
  const { data: { user }, error } = await studioClient().auth.getUser(token)
  if (error && (error.status ?? 500) >= 500) throw new Error('Service des comptes indisponible')
  if (error || !user?.email_confirmed_at || !user.email || user.is_anonymous || reservedAddress(user.email)) return null
  const { data, error: failure } = await studioClient(token).rpc('studio_member_profile', { p_scope: studioScope() })
  if (failure) throw new Error('Profil indisponible')
  if (data === null) return { token, profile: null, email: user.email }
  if (data?.id !== user.id || data.email !== user.email || !validEmail(data.email) ||
    ![data.first,data.last].every(n => typeof n === 'string' && n.trim() && n.length <= 100)) throw new Error('Profil invalide')
  return { token, profile: data as MemberProfile, email: user.email }
})

export async function requireMember() {
  const session = await memberSession()
  if (!session?.profile) redirect('/espace')
  return { token: session.token, profile: session.profile }
}

export async function bookingMember() {
  try {
    const session = await memberSession()
    if (session?.profile) return session
  } catch {
    console.warn('[member-session.ts > bookingMember] Profil indisponible, réservation invitée conservée.')
  }
  return null
}
