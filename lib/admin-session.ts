import 'server-only'

import { createHash } from 'node:crypto'
import { cache } from 'react'
import { cookies } from 'next/headers'
import type { User } from '@supabase/supabase-js'
import { studioClient, studioConfigured } from './studio-supabase'
import { adminOptions, openStudioSession, sessionToken, sessionUser } from './studio-session'
export { endStudioSession as logoutAdmin } from './studio-session'

function adminEmails(): string[] {
  const configured = process.env.STUDIO_ADMIN_EMAILS ?? process.env.STUDIO_ADMIN_EMAIL ?? ''
  return configured.split(',').map(value => value.trim().toLowerCase())
    .filter(email => email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
}

export function adminConfigured(): boolean {
  return studioConfigured() && adminEmails().length > 0
}

export function allowedAdminEmail(email: string): boolean {
  return adminConfigured() && adminEmails().includes(email.trim().toLowerCase())
}

function isConfirmedAdmin(user: User | null): boolean {
  return Boolean(user?.id && user.email_confirmed_at && !user.is_anonymous && user.email && allowedAdminEmail(user.email))
}

export const verifyToken = cache(async (token: string): Promise<boolean> => {
  const [user, membership] = await Promise.all([
    sessionUser(token), studioClient(token).rpc('studio_is_contact_admin'),
  ])
  if (!isConfirmedAdmin(user)) return false
  if (membership.error) {
    console.error('[admin-session.ts > verifyToken] Droits administrateur indisponibles ; code reçu :', membership.error.code)
    throw new Error('Impossible de vérifier les droits d’administration.')
  }
  return membership.data === true
})

export async function getAdminToken(): Promise<string | null> {
  if (!adminConfigured()) return null
  const token = await sessionToken(true)
  if (!token || !(await verifyToken(token))) return null
  return token
}

export async function isAdmin(): Promise<boolean> {
  return (await getAdminToken()) !== null
}

export async function loginAdmin(address: string, password: string): Promise<boolean> {
  const email = address.trim().toLowerCase()
  if (!allowedAdminEmail(email) || !password || password.length > 512) return false
  const { data, error } = await studioClient().auth.signInWithPassword({ email, password })
  if (error) {
    console.warn('[admin-session.ts > loginAdmin] Connexion refusée ; statut reçu :', error.status)
    if (error.status === 400 || error.status === 401 || error.status === 403) return false
    throw new Error('Le service d’authentification ne peut pas ouvrir la session.')
  }

  const session = data.session
  if (!session?.access_token || data.user?.email?.toLowerCase() !== email || !isConfirmedAdmin(data.user) ||
      !(await verifyToken(session.access_token))) return false
  return openStudioSession(session.access_token, session.expires_at ?? Date.now() / 1000 + session.expires_in, true)
}

const activationCookie = 'studio360-activation'
const activationOptions = { ...adminOptions, path: '/admin/activer' }

export async function activateAdmin(invitation: string, password: string): Promise<boolean | 'retry'> {
  if (!adminConfigured() || !/^[a-zA-Z0-9_-]{32,160}$/.test(invitation) ||
      password.trim().length < 12 || new TextEncoder().encode(password).length > 72) return false
  const jar = await cookies()
  const digest = createHash('sha256').update(invitation).digest('hex')
  const [previous, until, access] = jar.get(activationCookie)?.value.split('~') ?? []
  const now = Math.floor(Date.now() / 1000)
  let token: string
  let expiresAt: number
  if (previous === digest && access && Number(until) > now) {
    token = access
    expiresAt = Number(until)
  } else {
    const { data, error } = await studioClient().auth.verifyOtp({ type: 'invite', token_hash: invitation })
    if (error || !data.session || !isConfirmedAdmin(data.user)) return false
    token = data.session.access_token
    expiresAt = data.session.expires_at ?? now + data.session.expires_in
    // Supabase consomme le lien avant la mise à jour. Permettre un nouvel essai
    // sur cette page, dans ce navigateur seulement, sans ouvrir l’administration.
    const retryUntil = Math.min(now + 300, expiresAt)
    jar.set(activationCookie, [digest, retryUntil, token].join('~'), { ...activationOptions, maxAge: retryUntil - now })
  }
  if (!await verifyToken(token)) return false
  // L’API Auth déduit l’utilisateur du jeton vérifié, sans jeton de renouvellement.
  const result = await fetch(new URL('/auth/v1/user', process.env.STUDIO_SUPABASE_URL), {
    method: 'PUT', cache: 'no-store', redirect: 'error',
    headers: {
      apikey: process.env.STUDIO_SUPABASE_PUBLISHABLE_KEY!,
      Authorization: 'Bearer ' + token, 'Content-Type': 'application/json',
    },
    body: JSON.stringify({ password }),
  })
  if (!result.ok) {
    console.warn('[admin-session.ts > activateAdmin] Mot de passe non enregistré, statut', result.status)
    return 'retry'
  }
  jar.set(activationCookie, '', { ...activationOptions, maxAge: 0 })
  return openStudioSession(token, expiresAt, true)
}
