'use client'

import type { Workshop } from '@/lib/workshop-types'
import CalendrierAteliers from './CalendrierAteliers'
import Inscription, { type DemoCheckout, type Prefill } from './Inscription'

type Props = {
  today: string
  sessions: Workshop[]
  preferredId?: string
  cancelled?: string
  demo?: DemoCheckout
  member?: Prefill
}

export default function Planning({ today, sessions, preferredId, cancelled, demo, member }: Props) {
  return <CalendrierAteliers today={today} sessions={sessions} preferredId={preferredId} renderBooking={slot =>
    <Inscription key={slot.id + (cancelled ?? '')} direct session={slot} request={crypto.randomUUID()}
      demo={demo} member={member} />
  } />
}
