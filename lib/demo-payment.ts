import { hasInitialReceipt } from './demo-bookings'
import { isPreparedProof } from './demo-proof'
import { needsReview, type DemoEvent, type DemoHistory, type Participant } from './organiser'
import type { Workshop } from './workshop-types'

export type { DemoAct, DemoEvent, DemoHistory, DemoProof, DemoStage } from './organiser'
export type TimeLimits = { holdMinutes: number; reviewHours: number }
export const defaultLimits: TimeLimits = { holdMinutes: 15, reviewHours: 48 }

export function canApproveTransfer(person: Participant) {
  return person.payment === 'virement' && !person.paid && (hasInitialReceipt(person) ||
    (person.stage === 'proof' && isPreparedProof(person.proof, person.id)))
}

export function confirmed(person: Participant, price: number) {
  return person.stage ? person.stage === 'confirmed' : !needsReview(person, price)
}

function confirm(person: Participant, paid: boolean): Participant {
  return { ...person, stage: 'confirmed', paid, sent: true, expiresAt: undefined, reviewAt: undefined,
    reason: undefined, proof: undefined }
}

export function startPayment(person: Participant, slot: Workshop, limits: TimeLimits, now: number): Participant {
  if (slot.price_cents === 0 || person.payment === 'sur_place') return confirm(person, false)
  return { ...person, stage: 'checkout', expiresAt: Math.min(now + limits.holdMinutes * 60_000, Date.parse(slot.starts_at)) }
}

export type Operation = DemoEvent | { type: 'paid' | 'release' | 'send' }
type Result = { person: Participant } | { status: DemoHistory['status']; reason: string }

// Une action tardive ou répétée ne peut ni recréer une demande ni libérer deux fois sa place.
export function transition(person: Participant, slot: Workshop, event: Operation, limits: TimeLimits, now: number): Result | null {
  const checkout = person.stage === 'checkout' || person.stage === 'failed'
  const transfer = person.payment === 'virement' && !person.paid && slot.price_cents > 0
  const attaching = transfer && person.stage === 'declared'
  const paypal = person.payment === 'paypal' && (checkout || person.stage === 'paypal_pending')
  if ((checkout || attaching) && person.expiresAt && (now >= person.expiresAt || event.type === 'expire')) {
    return { status: 'expired', reason: 'Le délai de paiement est écoulé. La place a été libérée.' }
  }
  switch (event.type) {
    case 'release':
      return { status: 'cancelled', reason: 'Réservation annulée. La place a été libérée.' }
    case 'abandon':
      if (!checkout && !attaching && person.stage !== 'paypal_pending') return null
      return { status: 'abandoned', reason: 'Paiement abandonné. La place a été libérée.' }
    case 'change':
      if (!checkout || !slot.payments?.includes(event.payment) || event.payment === person.payment) return null
      return { person: event.payment === 'sur_place' ? confirm({ ...person, payment: event.payment }, false) :
        { ...person, payment: event.payment, stage: 'checkout' } }
    case 'failure':
      return checkout && person.payment === 'virement' ? { person: { ...person, stage: 'failed' } } : null
    case 'transfer':
      if (!checkout || !transfer) return null
      return { person: { ...person, stage: 'declared' } }
    case 'upload':
      if (!transfer || (!attaching && person.stage !== 'requested') || !isPreparedProof(event.proof, person.id)) return null
      return { person: { ...person, stage: 'proof', proof: event.proof, reason: undefined,
        expiresAt: undefined, reviewAt: now + limits.reviewHours * 3_600_000 } }
    case 'request-proof':
    case 'reject': {
      if (!transfer || typeof event.reason !== 'string' || event.reason.length > 240) return null
      const reason = event.reason.trim()
      if (!reason || (!canApproveTransfer(person) && !(person.stage === 'requested' && event.type === 'reject'))) return null
      if (event.type === 'reject') return { status: 'refused', reason }
      return { person: { ...person, simulated: true, stage: 'requested', proof: undefined, reviewAt: undefined, reason } }
    }
    case 'paypal-pending':
      if (!paypal || !checkout) return null
      // Une transaction soumise au prestataire attend son résultat. Elle ne doit pas expirer pendant le traitement.
      return { person: { ...person, stage: 'paypal_pending', expiresAt: undefined } }
    case 'paypal-success':
      return paypal ? { person: confirm(person, true) } : null
    case 'paypal-refused':
      return paypal ? { status: 'paypal-refused', reason: 'Paiement PayPal refusé. La place a été libérée.' } : null
    case 'paid':
      if (person.paid || slot.price_cents === 0 || (!canApproveTransfer(person) && person.payment !== 'sur_place')) return null
      return { person: confirm(person, true) }
    case 'send':
      return confirmed(person, slot.price_cents) ? { person: { ...person, sent: true } } : null
    default:
      return null
  }
}

// L’historique ne conserve ni justificatif ni liste des autres personnes.
export function archived(slot: Workshop, person: Participant, status: DemoHistory['status'], reason: string): DemoHistory {
  const { id, title, starts_at, audience, capacity, minutes, price_cents, remaining } = slot
  return {
    slot: { id, title, starts_at, audience, capacity, minutes, price_cents, remaining },
    person: { ...person, proof: undefined, ticketId: undefined, expiresAt: undefined, reviewAt: undefined },
    status, reason, refund: Boolean(person.paid && slot.price_cents > 0),
  }
}
