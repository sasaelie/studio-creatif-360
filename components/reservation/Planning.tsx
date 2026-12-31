'use client'

import type { PaymentContact } from '@/lib/ticket'
import type { BookingStatus, Payment, Workshop } from '@/lib/workshop-types'
import CalendrierAteliers from './CalendrierAteliers'
import Inscription from './Inscription'

type Props = {
  today: string
  sessions: Workshop[]
  contact: PaymentContact
  preferredId?: string
  cancelled?: string
  onReceipt?: (registration?: string) => void
  onDemo?: (session: Workshop, payment: Payment, form: FormData) => BookingStatus
  onReview?: (registration: string) => void
}

export default function Planning({ today, sessions, contact, preferredId, cancelled, onReceipt, onDemo, onReview }: Props) {
  return <CalendrierAteliers today={today} sessions={sessions} preferredId={preferredId} renderBooking={slot =>
    <Inscription key={slot.id + (cancelled ?? '')} direct session={slot} contact={contact} request={crypto.randomUUID()}
      onDemo={onDemo} onReview={onReview} onReceipt={onReceipt} />
  } />
}
