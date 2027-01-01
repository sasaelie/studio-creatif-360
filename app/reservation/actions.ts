'use server'

import { bookingMember } from '@/lib/member-session'
import { revalidatePath } from 'next/cache'
import { studioClient, studioConfigured } from '@/lib/studio-supabase'
import { studioScope } from '@/lib/studio-scope'
import { isWorkshopId } from '@/lib/workshops'
import { bookingMessages, isPayment, type BookingStatus } from '@/lib/workshop-types'
import { paymentOptions } from '@/lib/payment-options'
import { readRegistrationInput } from '@/lib/registration-input'
import { notifyBooking } from '@/lib/booking-notifications'

export type ReservationResult = BookingStatus | 'booked-email' | 'booked-manual'

function field(data: FormData, key: string, limit: number) {
  const values = data.getAll(key)
  if (values.length !== 1 || typeof values[0] !== 'string' || values[0].length > limit) return ''
  return values[0].trim()
}

export async function reserveSeat(_previous: ReservationResult | null, form: FormData): Promise<ReservationResult> {
  if (!studioConfigured()) {
    console.error('[actions.ts > reserveSeat] Configuration de réservation reçue', 'absente')
    return 'unavailable'
  }
  const input = readRegistrationInput(form)
  if (!input) {
    console.warn('[actions.ts > reserveSeat] Saisie ou autorisation invalide, type reçu', typeof form)
    return 'invalid'
  }
  const { request, first, last, email, minor, guardian, parental, privacy } = input
  const id = field(form, 'workshop', 36)
  const payment = field(form, 'payment', 16)

  if (!isWorkshopId(id) || !isPayment(payment) || !(await paymentOptions()).available.includes(payment)) {
    // Ne jamais consigner l’identité ou les coordonnées d’un élève.
    console.warn('[actions.ts > reserveSeat] Saisie ou autorisation invalide, public reçu', minor ? 'enfants' : 'adultes')
    return 'invalid'
  }
  try {
    const member = await bookingMember()
    if (form.get('member') === 'yes' && (!member || member.email.toLowerCase() !== email)) return 'session'
    const { data, error } = await studioClient(member?.token).rpc('studio_reserve_with_payment', {
      p_scope: studioScope(), p_id: id, p_request: request, p_first: first, p_last: last,
      p_email: email, p_phone: '', p_minor: minor, p_guardian: guardian, p_parental: parental, p_privacy: privacy,
      p_payment: payment,
    })
    if (error || typeof data !== 'string' || !Object.hasOwn(bookingMessages, data)) {
      console.error('[actions.ts > reserveSeat] Réponse de réservation invalide, code reçu', error?.code ?? typeof data)
      return 'unavailable'
    }
    if (data === 'booked' || data === 'full' || data === 'closed') {
      revalidatePath('/')
      revalidatePath('/reservation')
      if (member) revalidatePath('/espace', 'layout')
    }
    if (data === 'booked') {
      // Cette réponse confirme également la correspondance entre l’adresse et la demande.
      const delivery = await notifyBooking(request, email)
      if (delivery === 'accepted') return 'booked-email'
      if (delivery === 'manual') return 'booked-manual'
    }
    return data as BookingStatus
  } catch (error) {
    console.error('[actions.ts > reserveSeat] Réservation non vérifiée, type reçu', error instanceof Error ? error.name : typeof error)
    return 'unavailable'
  }
}
