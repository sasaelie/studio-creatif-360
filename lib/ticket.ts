import { isPayment, type Workshop, type Payment } from './workshop-types'

export type Ticket = Pick<Workshop, 'title' | 'starts_at' | 'audience' | 'minutes' | 'price_cents'> & {
  payment: Payment
  paid: boolean
}
export type PaymentContact = { whatsapp: string; iban: string; paypal: string }

export function validRequest(id: string) {
  return typeof id === 'string' && /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(id)
}

export function validTicket(data: Partial<Ticket> | null): data is Ticket {
  return Boolean(data && typeof data.title === 'string' && data.title.length <= 100 && data.title.trim() &&
    typeof data.starts_at === 'string' && Number.isFinite(Date.parse(data.starts_at)) &&
    (data.audience === 'enfants' || data.audience === 'adultes') &&
    typeof data.price_cents === 'number' && Number.isInteger(data.price_cents) && data.price_cents >= 0 && data.price_cents <= 50000 &&
    typeof data.minutes === 'number' && Number.isInteger(data.minutes) && data.minutes > 0 && data.minutes <= 240 &&
    isPayment(data.payment) && typeof data.paid === 'boolean')
}

export function reference(id: string) {
  return 'SC-' + id.slice(0, 8).toUpperCase()
}

// Le billet de démonstration est autonome. Aucun nom de participant ne passe dans le QR.
export function sampleHash(ticket: Ticket, code?: string) {
  const { title, starts_at, audience, minutes, price_cents, payment, paid } = ticket
  return 'essai=' + encodeURIComponent(JSON.stringify([title, starts_at, audience, minutes, price_cents, payment, paid, code]))
}

export function sampleTicket(fragment: string): (Ticket & { demoReference?: string }) | null {
  try {
    if (!fragment.startsWith('essai=') || fragment.length > 2000) return null
    const [title, starts_at, audience, minutes, price_cents, payment, paid, code] = JSON.parse(decodeURIComponent(fragment.slice(6)))
    const sample = { title, starts_at, audience, minutes, price_cents, payment, paid }
    // Les premiers exemples n’avaient pas de référence.
    const demoReference = typeof code === 'string' && /^SC-[A-F0-9]{8}$/.test(code) ? code : undefined
    return validTicket(sample) ? { ...sample, demoReference } : null
  } catch (error) {
    console.warn('[ticket.ts > sampleTicket] Exemple illisible, type reçu', error instanceof Error ? error.name : typeof error)
    return null
  }
}
