'use server'

import { redirect } from 'next/navigation'
import { adminConfigured, isAdmin, loginAdmin, logoutAdmin } from '@/lib/admin-session'
import { ContactConflictError, contactStoreConfigured, saveContact } from '@/lib/contact-store'
import { validateContactValues } from '@/lib/contact-values'

export type AdminStatus =
  | 'login-error'
  | 'session-expired'
  | 'unavailable'
  | 'invalid'
  | 'conflict'
  | 'save-error'
  | 'saved'
  | 'signed-out'
  | 'logout-error'

function finish(status?: AdminStatus): never {
  redirect(status ? `/admin?status=${status}` : '/admin')
}

function readField(data: FormData, name: string, limit: number): string | null {
  if (!(data instanceof FormData)) {
    console.warn('[actions.ts > readField] Formulaire attendu ; type reçu :', typeof data)
    return null
  }
  const entries = data.getAll(name)
  const value = entries[0]
  if (entries.length === 1 && typeof value === 'string' && value.length <= limit) return value
  // Les formulaires peuvent contenir des identifiants : journaliser le champ, jamais son contenu.
  console.warn('[actions.ts > readField] Champ absent, multiple ou hors limite ; nom reçu :', name)
  return null
}

export async function loginAction(data: FormData): Promise<void> {
  if (!adminConfigured()) finish('unavailable')
  const email = readField(data, 'email', 254)
  const password = readField(data, 'password', 512)
  if (!email || !password) finish('login-error')
  let accepted: boolean
  try {
    accepted = await loginAdmin(email, password)
  } catch (error) {
    console.error('[actions.ts > loginAction] Ouverture de session impossible ; type reçu :', error instanceof Error ? error.name : typeof error)
    finish('unavailable')
  }
  finish(accepted ? undefined : 'login-error')
}

export async function logoutAction(): Promise<void> {
  try {
    await logoutAdmin()
  } catch (error) {
    console.error('[actions.ts > logoutAction] Fermeture de session impossible ; type reçu :', error instanceof Error ? error.name : typeof error)
    finish('logout-error')
  }
  finish('signed-out')
}

export async function saveContactAction(data: FormData): Promise<void> {
  if (!adminConfigured()) finish('unavailable')
  let authenticated: boolean
  try {
    authenticated = await isAdmin()
  } catch (error) {
    console.error('[actions.ts > saveContactAction] Vérification de session impossible ; type reçu :', error instanceof Error ? error.name : typeof error)
    finish('unavailable')
  }
  if (!authenticated) finish('session-expired')
  if (!contactStoreConfigured()) finish('unavailable')

  const email = readField(data, 'email', 254)
  const whatsapp = readField(data, 'whatsapp', 64)
  const note = readField(data, 'note', 160)
  const revision = readField(data, 'revision', 36)
  if (email === null || whatsapp === null || note === null || !revision) finish('invalid')

  const validated = validateContactValues({ email, whatsapp, note })
  if (!validated.ok) finish('invalid')
  try {
    await saveContact(validated.value, revision)
  } catch (error) {
    if (error instanceof ContactConflictError) finish('conflict')
    console.error('[actions.ts > saveContactAction] Enregistrement impossible ; type reçu :', error instanceof Error ? error.name : typeof error)
    finish('save-error')
  }
  finish('saved')
}
