'use server'

import { isInterestProject, validEntryId } from '@/lib/interest-projects'
import { studioScope } from '@/lib/studio-scope'
import { studioClient, studioConfigured } from '@/lib/studio-supabase'

export async function enregistrerInteret(project: unknown, entryId: unknown): Promise<boolean> {
  if (!isInterestProject(project) || !validEntryId(entryId) || !studioConfigured()) return false
  try {
    // Aucune session ni coordonnée du visiteur n'accompagne ce geste.
    const { data, error } = await studioClient().rpc('studio_record_interest', {
      p_scope: studioScope(), p_project: project, p_entry_id: entryId,
    }).abortSignal(AbortSignal.timeout(8000))
    if (error || data !== true) {
      console.warn('[interet.ts > enregistrerInteret] Écriture non confirmée', error?.code || 'réponse inattendue')
      return false
    }
    return true
  } catch (error) {
    console.warn('[interet.ts > enregistrerInteret] Service indisponible', error instanceof Error ? error.name : typeof error)
    return false
  }
}
