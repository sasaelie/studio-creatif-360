import 'server-only'
import { cache } from 'react'
import { cookies } from 'next/headers'
import { studioClient, studioConfigured } from './studio-supabase'

const memberCookie = 'studio360-member'
const adminCookie = 'studio360-admin'
const options = { httpOnly: true, secure: process.env.NODE_ENV === 'production' }
const memberOptions = { ...options, path: '/', sameSite: 'lax' as const }
export const adminOptions = { ...options, path: '/admin', sameSite: 'strict' as const }

// Une identité par session. Le cookie de gestion reste limité à /admin.
// Ne jamais associer le profil d’un compte aux droits d’une ancienne connexion.
export async function sessionToken(team = false) {
  const jar = await cookies()
  const token = jar.get(memberCookie)?.value
  if (!token || (team && jar.get(adminCookie)?.value !== token)) return null
  return token
}

// Dédupliquer les lectures dans le rendu en cours uniquement, jamais entre requêtes.
export const sessionUser = cache(async (token: string) => {
  const { data, error } = await studioClient().auth.getUser(token)
  if (error) {
    console.warn('[studio-session.ts > sessionUser] Vérification refusée, statut', error.status)
    if ([400,401,403,404].includes(error.status ?? 0)) return null
    throw new Error('Impossible de vérifier la session auprès du service d’authentification.')
  }
  const user = data.user
  return user?.id && user.email_confirmed_at && user.email && !user.is_anonymous ? user : null
})

export async function openStudioSession(token: string, expiresAt: number, team: boolean) {
  const maxAge = Math.min(team ? 1800 : 3600, Math.floor(expiresAt) - Math.floor(Date.now() / 1000))
  if (!token || !Number.isFinite(maxAge) || maxAge <= 0) return false
  const jar = await cookies()
  jar.set(memberCookie, token, { ...memberOptions, sameSite: team ? 'strict' : 'lax', maxAge })
  jar.set(adminCookie, team ? token : '', { ...adminOptions, maxAge: team ? maxAge : 0 })
  return true
}

export async function endStudioSession() {
  const jar = await cookies()
  const token = jar.get(memberCookie)?.value ?? jar.get(adminCookie)?.value
  jar.set(memberCookie, '', { ...memberOptions, maxAge: 0 })
  jar.set(adminCookie, '', { ...adminOptions, maxAge: 0 })
  if (!token || !studioConfigured()) return
  const { error } = await studioClient().auth.admin.signOut(token, 'local')
  if (error) {
    console.warn('[studio-session.ts > endStudioSession] Révocation refusée, statut', error.status)
    if (![401,403,404].includes(error.status ?? 0)) {
      throw new Error('La fermeture de la session distante n’a pas pu être confirmée.')
    }
  }
}
