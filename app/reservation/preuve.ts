'use server'

import { getAdminToken } from '@/lib/admin-session'
import { studioScope } from '@/lib/studio-scope'
import { studioClient } from '@/lib/studio-supabase'
import { validRequest } from '@/lib/ticket'
import { acceptsProofs, openProof, sealProof, submittedImage } from '@/lib/transfer-proof'

type Status = 'empty' | 'received' | 'unavailable'

async function status(request: string): Promise<Status> {
  if (!validRequest(request) || !acceptsProofs()) return 'unavailable'
  const { data, error } = await studioClient().rpc('studio_proof_status', {
    p_scope: studioScope(), p_request: request,
  })
  if (error) throw error
  return data === 'empty' || data === 'received' ? data : 'unavailable'
}

export async function getProofStatus(request: string): Promise<Status> {
  try {
    return await status(request)
  } catch (error) {
    console.warn('[preuve.ts > getProofStatus] État indisponible', typeof error)
    return 'unavailable'
  }
}

export async function submitProof(request: string, form: FormData): Promise<'saved' | 'received' | 'unavailable' | 'invalid' | 'retry'> {
  try {
    const image = submittedImage(form)
    if (!image) return 'invalid'
    // Vérifier la demande avant le décodage, puis sous verrou lors du dépôt.
    const current = await status(request)
    if (current !== 'empty') return current
    const proof = await sealProof(image, request)
    if (!proof) return 'invalid'
    const { data, error } = await studioClient().rpc('studio_submit_proof', {
      p_scope: studioScope(), p_request: request, ...proof,
    })
    if (error) throw error
    return data === 'saved' || data === 'received' || data === 'unavailable' ? data : 'retry'
  } catch (error) {
    console.warn('[preuve.ts > submitProof] Envoi non confirmé', typeof error)
    return 'retry'
  }
}

export async function readProof(workshop: string, booking: string): Promise<string | null> {
  if (!validRequest(workshop) || !validRequest(booking) || !acceptsProofs()) return null
  try {
    const token = await getAdminToken()
    if (!token) return null
    const { data, error } = await studioClient(token).rpc('studio_admin_proof', {
      p_scope: studioScope(), p_id: workshop, p_booking: booking,
    })
    if (error) throw error
    return openProof(data)
  } catch (error) {
    console.warn('[preuve.ts > readProof] Consultation indisponible', typeof error)
    return null
  }
}
