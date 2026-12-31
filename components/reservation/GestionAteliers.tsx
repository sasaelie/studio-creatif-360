'use client'

import type { ReactNode } from 'react'
import { needsReview, type AdminWorkshop, type BookingActions, type SeriesActions } from '@/lib/organiser'
import { seriesDates } from '@/lib/series'
import type { Payment, Workshop } from '@/lib/workshop-types'
import AgendaOrganisateur from './AgendaOrganisateur'
import AtelierForm from './AtelierForm'
import FicheSeance from './FicheSeance'

type Props = BookingActions & SeriesActions & {
  sessions: AdminWorkshop[]
  today: string
  available: Payment[]
  initial: Workshop['audience']
  publish: (data: FormData) => Promise<void>
  notice?: ReactNode
  selectedDate?: string
  revision?: string
  error?: boolean
}

export default function GestionAteliers({ sessions, today, initial, available, publish, notice, error,
  revision, selectedDate, ...actions }: Props) {
  const items = sessions.map(session => ({
    id: session.id,
    starts_at: session.starts_at,
    capacity: session.capacity,
    closed: session.closed,
    count: session.bookings.length,
    pending: session.bookings.filter(person => needsReview(person, session.price_cents)).length,
    detail: <FicheSeance key={session.id} session={session} {...actions} />,
  }))
  return <AgendaOrganisateur today={today} items={items} revision={revision} selectedDate={selectedDate}
    notice={notice} error={error} create={day => <AtelierForm key={day} initial={initial} dates={seriesDates(today)}
      date={day} sessions={sessions} available={available} action={publish} />} />
}
