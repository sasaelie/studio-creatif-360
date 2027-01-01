import 'server-only'
import { validPaypalHandle } from './paypal'
import { studioScope } from './studio-scope'
import { studioClient, studioConfigured } from './studio-supabase'
import { validRequest, validTicket } from './ticket'

export async function readPaypalRecord(token: string): Promise<{ handle: string | null; revision: string }> {
  const { data, error } = await studioClient(token).rpc('studio_admin_paypal', { p_scope: studioScope() })
  if (error || !validRequest(data?.revision) || !(data.handle === null || validPaypalHandle(data.handle))) {
    console.error('[paypal-store.ts > readPaypalRecord] Fiche indisponible, code reçu', error?.code ?? 'fiche invalide')
    throw new Error('Lecture du profil PayPal impossible.')
  }
  return { handle: data.handle, revision: data.revision }
}

export async function savePaypalRecord(token: string, handle: string | null, revision: string) {
  if ((handle !== null && !validPaypalHandle(handle)) || !validRequest(revision)) {
    throw new Error('Profil ou version invalide.')
  }
  const { data, error } = await studioClient(token).rpc('studio_save_paypal', {
    p_scope: studioScope(), p_handle: handle, p_revision: revision,
  })
  if (error || typeof data !== 'boolean') {
    console.error('[paypal-store.ts > savePaypalRecord] Modification non confirmée, code reçu', error?.code ?? 'format invalide')
    throw new Error('Modification du profil PayPal impossible.')
  }
  return data ? 'saved' as const : 'conflict' as const
}

export async function paypalEnabled() {
  if (!studioConfigured()) return false
  try {
    const { data, error } = await studioClient().rpc('studio_paypal_enabled', { p_scope: studioScope() })
    if (error) console.warn('[paypal-store.ts > paypalEnabled] Option indisponible, code reçu', error.code)
    return !error && data === true
  } catch (error) {
    console.warn('[paypal-store.ts > paypalEnabled] Lecture indisponible, type reçu', typeof error)
    return false
  }
}

// Le navigateur ne fournit ni destinataire ni montant. Relire le statut avant
// de proposer un règlement, y compris si le lien personnel est rouvert plus tard.
export async function paypalForRequest(request: string) {
  if (!validRequest(request) || !studioConfigured()) return null
  const client = studioClient()
  const args = { p_scope: studioScope(), p_request: request }
  const [profile, ticket] = await Promise.all([
    client.rpc('studio_paypal_details', args), client.rpc('studio_ticket', args),
  ])
  if (profile.error || ticket.error) {
    console.warn('[paypal-store.ts > paypalForRequest] Lecture impossible, code reçu', profile.error?.code ?? ticket.error?.code)
    return null
  }
  const details = ticket.data
  if (!validTicket(details) || details.payment !== 'paypal' || details.paid || !details.price_cents) return null
  // Seules les demandes antérieures à la migration peuvent utiliser le profil historique.
  const handle = profile.data?.handle === null ? process.env.STUDIO_PAYPAL_ME : profile.data?.handle
  if (!validPaypalHandle(handle)) return null
  return { handle, cents: details.price_cents, live: studioScope() === 'production' }
}
