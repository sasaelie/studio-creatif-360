'use client'

import { useRef, useState, type ReactNode } from 'react'
import { seedBookings } from '@/lib/demo-bookings'
import type { DemoSession } from '@/lib/demo-sessions'
import type { AdminWorkshop } from '@/lib/organiser'
import type { Payment } from '@/lib/workshop-types'
import DemoAteliers from './DemoAteliers'
import styles from './DemoAteliers.module.css'

type Props = {
  today: string
  sessions: AdminWorkshop[]
  available: Payment[]
  selectedDate?: string
  children: ReactNode
}

// Conserver les effectifs et les liens entre les dates, sans copier les inscrits
// ni les identifiants de l’administration dans le simulateur.
function copySchedule(sessions: AdminWorkshop[], available: Payment[]): DemoSession[] {
  const series = new Map<string, string>()
  const now = Date.now()
  return sessions.filter(slot => !slot.closed && !slot.draft && Date.parse(slot.starts_at) > now)
    .map((slot, index): DemoSession => {
      const group = slot.series_id ?? slot.id
      const seriesId = series.get(group) ?? 'serie-' + series.size
      series.set(group, seriesId)
      const payments: Payment[] = slot.payments?.filter(mode => available.includes(mode)) ?? ['sur_place']
      const code = index.toString(16).toUpperCase().padStart(6, '0')
      const bookings = seedBookings(slot.bookings.length, slot.audience, code, false).map(person => ({
        ...person, payment: payments[0], paid: Boolean(payments[0] && payments[0] !== 'sur_place'),
      }))
      return {
        id: 'seance-' + index, series_id: seriesId, state: 'open',
        description: slot.description, materials: slot.materials,
        title: slot.title, audience: slot.audience, starts_at: slot.starts_at,
        minutes: slot.minutes, price_cents: slot.price_cents, payments,
        capacity: slot.capacity, remaining: slot.capacity - bookings.length, bookings,
      }
    })
}

export default function ApercuParticipants({ today, sessions, available, selectedDate, children }: Props) {
  const [copy, setCopy] = useState<DemoSession[]>()
  const launch = useRef<HTMLButtonElement>(null)

  function exit() {
    setCopy(undefined)
    requestAnimationFrame(() => launch.current?.focus())
  }

  return <>
    {copy && <DemoAteliers today={today} organiser={false}
      simulation={{ sessions: copy, available, selectedDate, exit }} />}
    <div hidden={Boolean(copy)} className={styles.demo}>
      <div className={styles.header}>
        <p>Pour tester une inscription sans modifier les réservations, choisissez « Participants ».</p>
        <div role="group" aria-label="Vue du planning" className={styles.tabs}>
          <button type="button" aria-pressed="true">Organisateur</button>
          <button type="button" ref={launch} aria-pressed="false"
            onClick={() => setCopy(copySchedule(sessions, available))}>Participants</button>
        </div>
      </div>
      {children}
    </div>
  </>
}
