'use server'

import { studioScope } from '@/lib/studio-scope'
import { studioClient } from '@/lib/studio-supabase'
import { paypalForRequest } from '@/lib/paypal-store'
import { validRequest, validTicket, type Ticket } from '@/lib/ticket'

export async function readPaypalPayment(request: string) {
  try {
    return await paypalForRequest(request)
  } catch (error) {
    console.warn('[actions.ts > readPaypalPayment] Profil indisponible, type reçu', typeof error)
    return null
  }
}

export async function readTicket(id: string): Promise<Ticket | 'missing' | 'unavailable'> {
  if (!validRequest(id)) return 'missing'
  try {
    const { data, error } = await studioClient().rpc('studio_ticket', { p_scope: studioScope(), p_request: id })
    if (!error && data === null) return 'missing'
    if (error || !validTicket(data)) {
      console.error('[actions.ts > readTicket] Consultation impossible, code reçu', error?.code ?? 'format inattendu')
      return 'unavailable'
    }
    const { title, audience, starts_at, minutes, price_cents, payment, paid } = data
    return { title, audience, starts_at, minutes, price_cents, payment, paid }
  } catch (error) {
    console.error('[actions.ts > readTicket] Service indisponible, type reçu', error instanceof Error ? error.name : typeof error)
    return 'unavailable'
  }
}
