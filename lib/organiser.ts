import type { Payment, Workshop } from './workshop-types'

export type DemoProof = { kind: 'sample' } | { kind: 'image'; file: File }
export type DemoStage = 'checkout' | 'failed' | 'paypal_pending' | 'declared' | 'proof' | 'requested' | 'confirmed'

export interface Participant {
  id: string
  first_name: string
  last_name: string
  email: string
  phone: string
  guardian: string | null
  payment?: Payment
  paid?: boolean
  reference?: string
  sent?: boolean
  simulated?: boolean
  stage?: DemoStage
  expiresAt?: number
  reviewAt?: number
  proof?: DemoProof
  reason?: string
  ticketId?: string
}

export type DemoHistory = {
  slot: Workshop
  person: Participant
  status: 'cancelled' | 'refused' | 'expired' | 'abandoned' | 'paypal-refused'
  reason: string
  refund: boolean
  removedSeries?: boolean
}
export type DemoEvent =
  | { type: 'transfer' | 'failure' | 'paypal-pending' | 'paypal-success' | 'paypal-refused' | 'abandon' | 'expire' }
  | { type: 'upload'; proof: Extract<DemoProof, { kind: 'image' }> }
  | { type: 'change'; payment: Payment }
  | { type: 'request-proof' | 'reject'; reason: string }

export type DemoAct = (slotId: string, registration: string, event: DemoEvent) => void

export type AdminWorkshop = Omit<Workshop, 'remaining'> & {
  closed: boolean
  draft?: boolean
  bookings: Participant[]
}

export type BookingActions = {
  demoAct?: DemoAct
  history?: DemoHistory[]
  manage: (data: FormData) => Promise<void>
  loadTicket?: (workshop: string, registration: string) => Promise<string | null>
  simulateDelivery?: (workshop: string, registration: string) => void
}

export type SeriesSummary = {
  version: string
  dates: Array<Pick<Workshop, 'starts_at' | 'minutes'> & { bookings: number; paid: number }>
}

export type SeriesResult = 'updated' | 'changed' | 'invalid' | 'conflict' | 'booked' | 'error'
export type ManageSeries = (id: string, version: string, data: FormData) => Promise<SeriesResult>

export type SeriesActions = {
  loadSeries: (id: string) => Promise<SeriesSummary | null>
  deleteSeries: (id: string, version: string, day: string, confirmed: boolean) => Promise<'changed' | 'deleted' | 'error'>
}

export function needsReview(person: Participant, price: number) {
  if (person.stage) return person.stage === 'proof' && Boolean(person.proof)
  return price > 0 && !person.paid && (person.payment === 'virement' || person.payment === 'paypal')
}

// Une demande de virement inachevée occupe une place, sans transmettre de fiche.
export function submitted(person: Participant) {
  return person.payment !== 'virement' || !person.stage || person.stage === 'proof' ||
    person.stage === 'requested' || person.stage === 'confirmed'
}
