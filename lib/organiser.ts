import type { Payment, Workshop } from './workshop-types'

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
}

export type AdminWorkshop = Omit<Workshop, 'remaining'> & {
  closed: boolean
  draft?: boolean
  bookings: Participant[]
}

export type BookingActions = {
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
  return price > 0 && !person.paid && (person.payment === 'virement' || person.payment === 'paypal')
}
