import 'server-only'
import { cache } from 'react'
import { revalidatePath, revalidateTag, unstable_cache } from 'next/cache'
import { site } from '@/data/site'
import { getAdminToken } from './admin-session'
import { validateContactValues, type ContactRecord, type ContactValues } from './contact-values'
import { studioClient, studioConfigured } from './studio-supabase'
import { studioScope as activeScope } from './studio-scope'

const publicCacheTag = 'studio-public-contact'
const fallback: ContactValues = { email: site.email, whatsapp: '', note: '' }
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
type ContactScope = 'preview' | 'production'

export const contactStoreConfigured = studioConfigured

export class ContactConflictError extends Error {
  constructor() {
    super('Les coordonnées ont changé. Rechargez la fiche avant de réessayer.')
    this.name = 'ContactConflictError'
  }
}

function initialValues(): ContactValues {
  const whatsapp = process.env.NEXT_PUBLIC_STUDIO_WHATSAPP_NUMBER || ''
  const initial = validateContactValues({ ...fallback, whatsapp })
  if (initial.ok) return initial.value
  console.error('[contact-store.ts > initialValues] Coordonnée initiale invalide. Valeur reçue :', initial.message)
  return { ...fallback }
}

async function adminClient() {
  if (!studioConfigured()) throw new Error('Le stockage des coordonnées n’est pas configuré.')
  const token = await getAdminToken()
  if (!token) throw new Error('Une session administrateur valide est requise.')
  return studioClient(token)
}

async function readRecord(client: ReturnType<typeof studioClient>, scope: ContactScope): Promise<ContactRecord> {
  const { data, error } = await client.from('studio_contact_settings')
    .select('email,whatsapp,note,revision').eq('scope', scope).single()
  if (error || !data) {
    console.error('[contact-store.ts > readRecord] Lecture de la fiche impossible. Code reçu :', error?.code || 'aucune fiche')
    throw new Error('Impossible de lire les coordonnées enregistrées.')
  }
  const record = validateContactValues(data)
  if (!record.ok || typeof data.revision !== 'string' || !uuid.test(data.revision)) {
    console.error('[contact-store.ts > readRecord] Fiche invalide. Valeur reçue :', record.ok ? 'révision invalide' : record.message)
    throw new Error('Les coordonnées enregistrées sont invalides.')
  }
  return { ...record.value, revision: data.revision }
}

export async function readContactRecord(): Promise<ContactRecord> {
  return readRecord(await adminClient(), activeScope())
}

// Une adresse publique de secours ou en cache ne doit jamais recevoir une alerte interne.
export async function notificationAddress(): Promise<string | null> {
  try {
    return (await readRecord(studioClient(), activeScope())).email
  } catch {
    console.warn('[contact-store.ts > notificationAddress] Adresse de notification indisponible')
    return null
  }
}

const readCachedValues = unstable_cache(async (scope: ContactScope): Promise<ContactValues> => {
  const { email, whatsapp, note } = await readRecord(studioClient(), scope)
  return { email, whatsapp, note }
}, ['studio-supabase-public-contact-v1', process.env.STUDIO_SUPABASE_URL ?? ''], { revalidate: 300, tags: [publicCacheTag] })

export const getPublicContact = cache(async (): Promise<ContactValues> => {
  if (!studioConfigured()) return initialValues()
  try {
    return await readCachedValues(activeScope())
  } catch (error) {
    console.error('[contact-store.ts > getPublicContact] Lecture publique indisponible. Erreur reçue :', error instanceof Error ? error.name : typeof error)
    // En cas de panne, l’ancien numéro d’environnement a peut-être déjà été effacé.
    return { ...fallback }
  }
})

export async function saveContact(values: ContactValues, revision: string | null): Promise<void> {
  const client = await adminClient()
  const record = validateContactValues(values)
  if (!record.ok) throw new Error(record.message)
  if (typeof revision !== 'string' || !uuid.test(revision)) throw new Error('La version de la fiche de contact est invalide.')

  const scope = activeScope()
  // PostgreSQL compare la révision et écrit dans une seule instruction.
  const { data, error } = await client.from('studio_contact_settings').update(record.value)
    .eq('scope', scope).eq('revision', revision).select('revision').maybeSingle()
  if (error) {
    console.error('[contact-store.ts > saveContact] Écriture de la fiche impossible. Code reçu :', error.code)
    throw new Error('Impossible d’enregistrer les coordonnées.')
  }
  if (!data) {
    const current = await readRecord(client, scope)
    if (current.revision !== revision) throw new ContactConflictError()
  }
  if (!data || typeof data.revision !== 'string' || !uuid.test(data.revision) || data.revision === revision) {
    console.error('[contact-store.ts > saveContact] Mise à jour non confirmée. Valeur reçue :', data ? 'révision invalide' : 'aucune fiche modifiée')
    throw new Error('Impossible de confirmer la mise à jour des coordonnées.')
  }
  revalidateTag(publicCacheTag)
  revalidatePath('/', 'layout')
}
