'use client'

import type { PaymentContact } from '@/lib/ticket'
import type { Workshop } from '@/lib/workshop-types'
import CalendrierAteliers from './CalendrierAteliers'
import Inscription, { type DemoCheckout } from './Inscription'

type Props = {
  today: string
  sessions: Workshop[]
  contact: PaymentContact
  preferredId?: string
  cancelled?: string
  demo?: DemoCheckout
}

export default function Planning({ today, sessions, contact, preferredId, cancelled, demo }: Props) {
  return <CalendrierAteliers today={today} sessions={sessions} preferredId={preferredId} renderBooking={slot =>
    <Inscription key={slot.id + (cancelled ?? '')} direct session={slot} contact={contact} request={crypto.randomUUID()}
      demo={demo} />
  } />
}
