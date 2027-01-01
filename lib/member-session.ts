import 'server-only'
import { cache } from 'react'
import { allowedAdminEmail, verifyToken } from './admin-session'
import { openStudioSession, sessionToken, sessionUser } from './studio-session'
import { redirect } from 'next/navigation'
import type { Session } from '@supabase/supabase-js'
import { studioClient, studioConfigured } from './studio-supabase'
import { studioScope } from './studio-scope'
import { validEmail } from './registration-input'

export { endStudioSession as endSession } from './studio-session'
export { allowedAdminEmail as reservedAddress } from './admin-session'
export type MemberProfile = { id: string; first: string; last: string; email: string }

export async function saveSession(session: Session) {
  return openStudioSession(session.access_token, session.expires_at ?? 0, false)
}

// Les données personnelles sont lues avec le jeton du membre, même pour l’équipe.
export const memberSession = cache(async () => {
  const token = await sessionToken()
  if (!token || !studioConfigured()) return null
  const [user, { data, error }] = await Promise.all([
    sessionUser(token), studioClient(token).rpc('studio_member_profile', { p_scope: studioScope() }),
  ])
  if (!user?.email) return null
  if (error) throw new Error('Profil indisponible')
  const admin = allowedAdminEmail(user.email) && await verifyToken(token)
  const identity = { token, admin, email: user.email }
  if (data === null) return { ...identity, profile: null }
  if (data?.id !== user.id || data.email !== user.email || !validEmail(data.email) ||
    ![data.first,data.last].every(n => typeof n === 'string' && n.trim() && n.length <= 100)) throw new Error('Profil invalide')
  return { ...identity, profile: data as MemberProfile }
})

export async function requireMember() {
  const session = await memberSession()
  if (!session) redirect('/espace')
  if (!session.profile) redirect('/espace#completer')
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
