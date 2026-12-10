import 'server-only'

import { cookies } from 'next/headers'
import type { User } from '@supabase/supabase-js'
import { studioClient, studioConfigured } from './studio-supabase'

const cookieName = 'studio360-admin'
const maxSessionSeconds = 30 * 60
const cookieOptions = {
  path: '/admin',
  httpOnly: true,
  sameSite: 'strict' as const,
  secure: process.env.NODE_ENV === 'production',
}

function adminEmail(): string {
  return process.env.STUDIO_ADMIN_EMAIL?.trim().toLowerCase() ?? ''
}

export function adminConfigured(): boolean {
  return studioConfigured() && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(adminEmail())
}

function isConfirmedAdmin(user: User | null): boolean {
  return Boolean(user?.id && user.email_confirmed_at && !user.is_anonymous && user.email?.toLowerCase() === adminEmail())
}

async function verifyToken(token: string): Promise<boolean> {
  // GoTrue valide le jeton dans le projet de l’ASBL et renvoie l’identité actuelle.
  const { data, error } = await studioClient().auth.getUser(token)
  if (error) {
    console.warn('[admin-session.ts > verifyToken] Vérification de l’identité refusée ; statut reçu :', error.status)
    if (error.status === 400 || error.status === 401 || error.status === 403 || error.status === 404) return false
    throw new Error('Impossible de vérifier la session auprès du service d’authentification.')
  }
  if (!isConfirmedAdmin(data.user)) return false
  const membership = await studioClient(token).rpc('studio_is_contact_admin')
  if (membership.error) {
    console.error('[admin-session.ts > verifyToken] Droits administrateur indisponibles ; code reçu :', membership.error.code)
    throw new Error('Impossible de vérifier les droits d’administration.')
  }
  return membership.data === true
}

export async function getAdminToken(): Promise<string | null> {
  if (!adminConfigured()) return null
  const token = (await cookies()).get(cookieName)?.value
  if (!token || !(await verifyToken(token))) return null
  return token
}

export async function isAdmin(): Promise<boolean> {
  return (await getAdminToken()) !== null
}

export async function loginAdmin(password: string): Promise<boolean> {
  if (!adminConfigured() || !password || password.length > 512) return false
  const { data, error } = await studioClient().auth.signInWithPassword({ email: adminEmail(), password })
  if (error) {
    console.warn('[admin-session.ts > loginAdmin] Connexion refusée ; statut reçu :', error.status)
    if (error.status === 400 || error.status === 401 || error.status === 403) return false
    throw new Error('Le service d’authentification ne peut pas ouvrir la session.')
  }

  const session = data.session
  if (!session?.access_token || !isConfirmedAdmin(data.user) || !(await verifyToken(session.access_token))) return false
  const nowSeconds = Math.floor(Date.now() / 1000)
  const remaining = session.expires_at === undefined ? session.expires_in : session.expires_at - nowSeconds
  const maxAge = Math.min(maxSessionSeconds, Math.floor(remaining))
  if (!Number.isFinite(maxAge) || maxAge <= 0) return false

  // Garder uniquement le jeton d’accès limite la session et évite son renouvellement silencieux.
  const jar = await cookies()
  jar.set(cookieName, session.access_token, { ...cookieOptions, maxAge })
  return true
}

export async function logoutAdmin(): Promise<void> {
  const jar = await cookies()
  const token = jar.get(cookieName)?.value
  jar.set(cookieName, '', { ...cookieOptions, maxAge: 0 })
  if (!adminConfigured() || !token) return

  // Cet appel cible la session du JWT fourni et utilise la clé publiable du projet.
  const { error } = await studioClient().auth.admin.signOut(token, 'local')
  if (error) {
    console.warn('[admin-session.ts > logoutAdmin] Révocation de la session refusée ; statut reçu :', error.status)
    if (error.status !== 401 && error.status !== 403 && error.status !== 404) {
      throw new Error('La fermeture de la session distante n’a pas pu être confirmée.')
    }
  }
}
