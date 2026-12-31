'use client'

import type { ReactNode } from 'react'
import { needsReview, type AdminWorkshop, type BookingActions, type ManageSeries, type SeriesActions } from '@/lib/organiser'
import { seriesDates } from '@/lib/series'
import type { Payment, Workshop } from '@/lib/workshop-types'
import AgendaOrganisateur from './AgendaOrganisateur'
import MesAteliers, { ReservationsOrganisateur, seriesIndex } from './MesAteliers'
import AtelierForm from './AtelierForm'
import FicheSeance from './FicheSeance'

type Props = BookingActions & SeriesActions & {
  manageSeries: ManageSeries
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
  revision, selectedDate, manageSeries, ...actions }: Props) {
  const groups = seriesIndex(sessions)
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
    workshopCount={groups.length} renderPanel={(panel, showDay) => panel === 'bookings'
      ? <ReservationsOrganisateur sessions={sessions} {...actions} />
      : <MesAteliers groups={groups} today={today} showDay={showDay} available={available}
        loadSeries={actions.loadSeries} deleteSeries={actions.deleteSeries} manageSeries={manageSeries} />}
    notice={notice} error={error} create={day => <AtelierForm key={day} initial={initial} dates={seriesDates(today)}
      date={day} sessions={sessions} available={available} action={publish} />} />
}
