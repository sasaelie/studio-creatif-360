'use client'

import type { PaymentContact } from '@/lib/ticket'
import type { BookingStatus, Payment, Workshop } from '@/lib/workshop-types'
import CalendrierAteliers from './CalendrierAteliers'
import Inscription from './Inscription'

type Props = {
  today: string
  sessions: Workshop[]
  contact: PaymentContact
  onDemo?: (session: Workshop, payment: Payment, form: FormData) => BookingStatus
}

export default function Planning({ today, sessions, contact, onDemo }: Props) {
  return <CalendrierAteliers today={today} sessions={sessions} renderBooking={slot =>
    <Inscription key={slot.id} direct session={slot} contact={contact} request={crypto.randomUUID()} onDemo={onDemo} />
  } />
}
