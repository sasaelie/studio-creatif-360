import type { DemoSession } from './demo-sessions'
import { needsReview, type Participant } from './organiser'
import { reference } from './ticket'
import type { Payment, Workshop } from './workshop-types'

const names = [['Lou', 'Martin'], ['Sam', 'Fleur'], ['Jo', 'Leroy'], ['Nina', 'Petit'], ['Noé', 'Robert']]

export function seedBookings(count: number, audience: Workshop['audience'], code: string, pending: boolean): Participant[] {
  return Array.from({ length: count }, (_, n) => {
    const [first, last] = names[n]
    const transfer = n === 0 && pending
    return {
      id: code + n, reference: 'SC-E' + code + n,
      first_name: first, last_name: last, email: 'exemple' + (n + 1) + '@example.test',
      phone: '', guardian: audience === 'enfants' ? 'Dominique ' + last : null,
      payment: transfer ? 'virement' : n === 1 ? 'paypal' : 'sur_place', paid: n === 1,
    }
  })
}

export function demoParticipant(form: FormData, payment: Payment): Participant | null {
  const name = (key: string) => String(form.get(key) ?? '').trim().replace(/\s+/g, ' ')
  const id = name('request')
  const first = name('first')
  const last = name('last')
  const guardian = name('guardian')
  const email = name('email').toLowerCase()
  if (!id || !first || !last || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || name('privacy') !== 'yes' ||
      (name('minor') === 'yes' && (guardian.length < 2 || name('parental') !== 'yes'))) return null
  return {
    id, reference: reference(id), payment, paid: false, simulated: true,
    first_name: first, last_name: last, guardian: guardian || null, email, phone: '',
  }
}

// Comme dans registrations_person, deux enfants peuvent partager l’adresse d’un parent.
export function sameParticipant(a: Participant, b: Participant) {
  return a.email.toLowerCase() === b.email.toLowerCase() &&
    a.first_name.toLowerCase() === b.first_name.toLowerCase() &&
    a.last_name.toLowerCase() === b.last_name.toLowerCase()
}

// Le calendrier et la fiche des inscrits doivent toujours refléter le même effectif.
export function withBookings(slot: DemoSession, bookings: Participant[]): DemoSession {
  return { ...slot, bookings, remaining: slot.capacity - bookings.length }
}

export function updateBooking(slot: DemoSession, id: string, operation: string): DemoSession | null {
  const person = slot.bookings.find(entry => entry.id === id)
  if (!person) return null
  if (operation === 'release') return withBookings(slot, slot.bookings.filter(entry => entry !== person))
  if (operation !== 'paid' && operation !== 'send') return null
  if (operation === 'send' && needsReview(person, slot.price_cents)) return null
  const change = operation === 'paid' ? { paid: true } : { sent: true }
  return withBookings(slot, slot.bookings.map(entry => entry === person ? { ...person, ...change } : entry))
}
