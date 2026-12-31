'use server'

import { revalidatePath } from 'next/cache'
import { studioClient, studioConfigured } from '@/lib/studio-supabase'
import { studioScope } from '@/lib/studio-scope'
import { isWorkshopId } from '@/lib/workshops'
import { bookingMessages, isPayment, type BookingStatus } from '@/lib/workshop-types'
import { paymentOptions } from '@/lib/payment-options'
import { validRequest } from '@/lib/ticket'

function field(data: FormData, key: string, limit: number) {
  const values = data.getAll(key)
  if (values.length !== 1 || typeof values[0] !== 'string' || values[0].length > limit) return ''
  return values[0].trim()
}

export async function reserveSeat(_previous: BookingStatus | null, form: FormData): Promise<BookingStatus> {
  if (!studioConfigured()) {
    console.error('[actions.ts > reserveSeat] Configuration de réservation reçue', 'absente')
    return 'unavailable'
  }
  const id = field(form, 'workshop', 36)
  const request = field(form, 'request', 36)
  const first = field(form, 'first', 100)
  const last = field(form, 'last', 100)
  const payment = field(form, 'payment', 16)
  const email = field(form, 'email', 254).toLowerCase()
  const minor = field(form, 'minor', 3) === 'yes'
  const guardian = minor ? field(form, 'guardian', 200) : null
  const parental = minor && field(form, 'parental', 3) === 'yes'
  const privacy = field(form, 'privacy', 3) === 'yes'

  if (!isWorkshopId(id) || !validRequest(request) || !first || !last || !privacy ||
      !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || !isPayment(payment) ||
      !paymentOptions().available.includes(payment) || (minor && (!guardian || guardian.length < 2 || !parental))) {
    // Ne jamais consigner l’identité ou les coordonnées d’un élève.
    console.warn('[actions.ts > reserveSeat] Saisie ou autorisation invalide, public reçu', minor ? 'enfants' : 'adultes')
    return 'invalid'
  }
  try {
    const { data, error } = await studioClient().rpc('studio_reserve_with_payment', {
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
    }
    return data as BookingStatus
  } catch (error) {
    console.error('[actions.ts > reserveSeat] Réservation non vérifiée, type reçu', error instanceof Error ? error.name : typeof error)
    return 'unavailable'
  }
}
