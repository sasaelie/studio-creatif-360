export type Workshop = {
  id: string
  title: string
  audience: 'enfants' | 'adultes'
  starts_at: string
  minutes: number
  price_cents: number
  capacity: number
  remaining: number
}

export const bookingMessages = {
  booked: 'Votre place est réservée. Notez la date et l’heure de votre séance. Pour un changement, contactez l’atelier.',
  closed: 'Les inscriptions à cette séance sont closes. Choisissez une autre date.',
  full: 'La dernière place vient d’être réservée. Choisissez une autre séance.',
  duplicate: 'Inscription non ajoutée. Contactez l’atelier pour vérifier si vous avez déjà une place.',
  invalid: 'Vérifiez les coordonnées, le numéro de téléphone et les autorisations demandées.',
  unavailable: 'Nous ne pouvons pas confirmer l’inscription pour le moment. Réessayez ou contactez l’atelier.',
} as const

export type BookingStatus = keyof typeof bookingMessages

export function formatSession(session: Workshop) {
  const date = new Date(session.starts_at)
  const timeZone = 'Europe/Brussels'
  const day = date.toLocaleDateString('fr-BE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone })
  const clock = new Intl.DateTimeFormat('fr-BE', { hour: '2-digit', minute: '2-digit', timeZone })
  const start = clock.format(date)
  const end = clock.format(date.getTime() + session.minutes * 60_000)
  const price = (session.price_cents / 100).toLocaleString('fr-BE', { style: 'currency', currency: 'EUR', minimumFractionDigits: 0 })
  return { day, start, end, price }
}
