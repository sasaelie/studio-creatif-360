import type { CourseDetails } from './course-details'

export const paymentLabels = { sur_place: 'Sur place', virement: 'Virement bancaire', paypal: 'PayPal' } as const
export type Payment = keyof typeof paymentLabels
export function isPayment(value: unknown): value is Payment {
  return typeof value === 'string' && Object.hasOwn(paymentLabels, value)
}

export type Workshop = CourseDetails & {
  id: string
  title: string
  audience: 'enfants' | 'adultes'
  starts_at: string
  minutes: number
  price_cents: number
  capacity: number
  remaining: number
  payments?: Payment[]
  series_id?: string
}

export const bookingMessages = {
  session: 'Votre session a changé. Reconnectez-vous dans Mon espace avant de réserver.',
  booked: 'Votre place est réservée. Notez la date et l’heure de votre séance. Pour un changement, contactez l’atelier.',
  closed: 'Les inscriptions à cette séance sont closes. Choisissez une autre date.',
  full: 'La dernière place vient d’être réservée. Choisissez une autre séance.',
  duplicate: 'Inscription non ajoutée. Contactez l’atelier pour vérifier si vous avez déjà une place.',
  invalid: 'Vérifiez vos coordonnées, le mode de règlement et les autorisations demandées.',
  unavailable: 'Nous ne pouvons pas confirmer l’inscription pour le moment. Réessayez ou contactez l’atelier.',
} as const

export type BookingStatus = keyof typeof bookingMessages

export function formatSession(session: Pick<Workshop, 'starts_at' | 'minutes' | 'price_cents'>) {
  const date = new Date(session.starts_at)
  const timeZone = 'Europe/Brussels'
  const day = date.toLocaleDateString('fr-BE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone })
  const clock = new Intl.DateTimeFormat('fr-BE', { hour: '2-digit', minute: '2-digit', timeZone })
  const start = clock.format(date)
  const end = clock.format(date.getTime() + session.minutes * 60_000)
  const price = (session.price_cents / 100).toLocaleString('fr-BE', {
    style: 'currency', currency: 'EUR', minimumFractionDigits: session.price_cents % 100 ? 2 : 0,
  })
  return { day, start, end, price }
}
