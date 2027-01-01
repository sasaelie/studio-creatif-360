'use server'

import { redirect } from 'next/navigation'
import { activateAdmin } from '@/lib/admin-session'

export async function acceptInvitation(_previous: string, form: FormData): Promise<string> {
  if (!(form instanceof FormData)) return 'Invitation invalide.'
  function field(key: string) {
    const values = form.getAll(key)
    return values.length === 1 && typeof values[0] === 'string' ? values[0] : ''
  }
  const password = field('password')
  if (password !== field('confirmation')) return 'Les deux mots de passe doivent être identiques.'
  if (password.trim().length < 12) return 'Choisissez un mot de passe d’au moins 12 caractères.'
  if (new TextEncoder().encode(password).length > 72) return 'Ce mot de passe est trop long. Essayez une phrase plus courte.'
  try {
    const activated = await activateAdmin(field('invitation'), password)
    if (activated === 'retry') return 'Mot de passe non enregistré. Réessayez avec une autre phrase dans les cinq minutes, sans quitter cette page.'
    if (!activated) {
      return 'Activation impossible. Si le lien a expiré ou a déjà servi, demandez une nouvelle invitation au Studio.'
    }
  } catch (error) {
    console.error('[actions.ts > acceptInvitation] Activation indisponible, type reçu', error instanceof Error ? error.name : typeof error)
    return 'Le service est momentanément indisponible. Réessayez dans quelques instants.'
  }
  redirect('/admin')
}
