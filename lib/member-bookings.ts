import 'server-only'
import { requireMember } from './member-session'
import { studioClient } from './studio-supabase'
import { studioScope } from './studio-scope'
import { validTicket, validRequest, type Ticket } from './ticket'

export type Entry = Ticket & { request: string; first: string }

export async function bookings(): Promise<Entry[]> {
  const { token } = await requireMember()
  const { data, error } = await studioClient(token).rpc('studio_member_bookings', { p_scope: studioScope() })
  if (error || !Array.isArray(data) || !data.every(item => validRequest(item?.request) &&
    typeof item.first === 'string' && validTicket(item))) throw new Error('Réservations indisponibles')
  return data
}

export function confirmed(item: Entry) {
  return !item.price_cents || item.payment === 'sur_place' || item.paid
}
export function past(item: Entry) {
  return Date.parse(item.starts_at) + item.minutes * 60000 < Date.now()
}
