'use server'

import { revalidatePath } from 'next/cache'
import { studioClient, studioConfigured } from '@/lib/studio-supabase'
import { studioScope } from '@/lib/studio-scope'
import { isWorkshopId } from '@/lib/workshops'
import { bookingMessages, type BookingStatus } from '@/lib/workshop-types'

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
  const phone = field(form, 'phone', 50)
  const email = field(form, 'email', 254).toLowerCase()
  const minor = field(form, 'minor', 3) === 'yes'
  const guardian = minor ? field(form, 'guardian', 200) : null
  const parental = minor && field(form, 'parental', 3) === 'yes'
  const privacy = field(form, 'privacy', 3) === 'yes'
  const digitCount = phone.replace(/\D/g, '').length

  if (!isWorkshopId(id) || !isWorkshopId(request) || !first || !last || !privacy ||
      !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || !/^\+?[\d ()\-.]+$/.test(phone) ||
      digitCount < 7 || digitCount > 15 || (minor && (!guardian || guardian.length < 2 || !parental))) {
    // Ne jamais consigner l’identité ou les coordonnées d’un élève.
    console.warn('[actions.ts > reserveSeat] Saisie ou autorisation invalide, public reçu', minor ? 'enfants' : 'adultes')
    return 'invalid'
  }
  try {
    const { data, error } = await studioClient().rpc('studio_reserve', {
      p_scope: studioScope(), p_id: id, p_request: request, p_first: first, p_last: last,
      p_email: email, p_phone: phone, p_minor: minor, p_guardian: guardian, p_parental: parental, p_privacy: privacy,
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
