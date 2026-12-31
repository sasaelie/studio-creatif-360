'use client'

import { useState } from 'react'
import type { DemoSession } from '@/lib/demo-sessions'
import { needsReview } from '@/lib/organiser'
import { sampleHash } from '@/lib/ticket'
import { formatSession, paymentLabels } from '@/lib/workshop-types'
import buttons from '../ui/ActionLink.module.css'
import styles from './ReservationsEssai.module.css'

type Props = {
  sessions: DemoSession[]
  receipt?: string
  cancel: (workshop: string, registration: string) => void
  review: (registration: string) => void
}

export default function ReservationsEssai({ sessions, receipt, cancel, review }: Props) {
  const [confirming, setConfirming] = useState<string>()
  const reservations = sessions.flatMap(slot => slot.bookings
    .filter(person => person.simulated || person.sent)
    .map(person => ({ slot, person })))
    .sort((a, b) => Date.parse(a.slot.starts_at) - Date.parse(b.slot.starts_at))
  if (!reservations.length) return null

  return <section className={styles.inbox} data-inbox="" aria-label="Mes réservations d’essai">
    <h3>Mes réservations d’essai</h3>
    <ul>
      {reservations.map(({ slot, person }) => {
        const { day, start, end, price } = formatSession(slot)
        const payment = person.payment ?? 'sur_place'
        const pending = needsReview(person, slot.price_cents)
        const asking = confirming === person.id
        return <li key={person.id}>
          <h4>{slot.title} · {slot.audience}</h4>
          <time dateTime={slot.starts_at}>{day} · {start} – {end}</time>
          <p>{person.first_name} {person.last_name} · {person.reference}</p>
          <p className={styles.payment} data-pending={pending}>
            {slot.price_cents ? <>{price} · {paymentLabels[payment]} · {pending ? 'À vérifier' : person.paid ? 'Payé' : 'À régler'}</> : 'Gratuit'}
          </p>
          {asking && <p role="status">L’annulation libérera cette place dans le calendrier d’essai.</p>}
          <div className={styles.actions}>
            {!asking && receipt !== person.id && (pending
              ? <button type="button" className={buttons.action} onClick={() => review(person.id)}>
                Voir la demande côté organisateur
              </button>
              : <a className={buttons.action} target="_blank" rel="noopener noreferrer"
                href={'/reservation/billet#' + sampleHash({ ...slot, payment, paid: Boolean(person.paid) }, person.reference)}>
                Ouvrir ma réservation<span className="sr-only"> (nouvel onglet)</span>
              </a>)}
            <button type="button" className={buttons.action} aria-expanded={asking}
              onClick={() => setConfirming(asking ? undefined : person.id)}>
              {asking ? 'Garder ma place' : 'Annuler ma réservation'}
            </button>
            {asking && <button type="button" className={buttons.action + ' ' + styles.confirm} onClick={() => {
              setConfirming(undefined)
              cancel(slot.id, person.id)
            }}>Confirmer l’annulation</button>}
          </div>
        </li>
      })}
    </ul>
  </section>
}
