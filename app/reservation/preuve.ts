'use server'

import { createHash } from 'node:crypto'
import { getAdminToken } from '@/lib/admin-session'
import { studioScope } from '@/lib/studio-scope'
import { studioClient } from '@/lib/studio-supabase'
import { validRequest } from '@/lib/ticket'
import { readTicket } from './billet/actions'

export type ProofParty = { request: string } | { workshop: string; booking: string }

const digest = (value: string) => createHash('sha256').update(value).digest('hex')

// L’équipe et le porteur du billet obtiennent le même canal sans échanger
// leurs identifiants. Aucun fichier ne passe par une action serveur.
async function accessSeed(party: ProofParty) {
  const p_scope = studioScope()
  if ('request' in party) {
    if (!validRequest(party.request)) return null
    const ticket = await readTicket(party.request)
    if (typeof ticket === 'string' || ticket.payment !== 'virement' || !ticket.price_cents || ticket.paid) return null
    return digest('studio-proof/' + p_scope + '/' + party.request.toLowerCase())
  }
  if (!validRequest(party.workshop) || !validRequest(party.booking)) return null
  const token = await getAdminToken()
  if (!token) return null
  const { data, error } = await studioClient(token).rpc('studio_admin_live_proof', {
    p_scope, p_id: party.workshop, p_booking: party.booking,
  })
  if (error || typeof data !== 'string' || !/^[a-f0-9]{64}$/.test(data)) return null
  return data
}

export async function proofAccess(party: ProofParty) {
  try {
    if (!party || typeof party !== 'object') return null
    const key = process.env.STUDIO_SUPABASE_PUBLISHABLE_KEY
    const url = process.env.STUDIO_SUPABASE_URL
    if (!key || !url) return null
    const fixture = process.env.STUDIO_E2E === '1' && studioScope() === 'preview' &&
      url === 'http://127.0.0.1:37391' && key === 'studio-local-publishable'
    if (!fixture && (!key.startsWith('sb_publishable_') || !/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(url))) return null
    const seed = await accessSeed(party)
    if (!seed) return null
    return {
      endpoint: new URL('/realtime/v1', url).href.replace(/^http/, 'ws'), publishable: key,
      room: digest('room/' + seed), secret: digest('proof/' + seed),
    }
  } catch (error) {
    console.warn('[preuve.ts > proofAccess] Direct indisponible, type reçu', typeof error)
    return null
  }
}
