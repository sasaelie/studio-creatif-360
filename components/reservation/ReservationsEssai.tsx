'use client'

import { useState } from 'react'
import { confirmed, type DemoAct, type DemoHistory } from '@/lib/demo-payment'
import type { DemoSession } from '@/lib/demo-sessions'
import { useTicketPath } from './demo-tickets'
import { formatSession, paymentLabels } from '@/lib/workshop-types'
import buttons from '../ui/ActionLink.module.css'
import PaiementEssai from './PaiementEssai'
import styles from './ReservationsEssai.module.css'

type Props = {
  sessions: DemoSession[]
  receipt?: string
  cancel: (workshop: string, registration: string) => void
  review: (registration: string) => void
  act: DemoAct
  history: DemoHistory[]
}

export default function ReservationsEssai({ sessions, receipt, cancel, review, act, history }: Props) {
  const ticketPath = useTicketPath()
  const [confirming, setConfirming] = useState<string>()
  const reservations = sessions.flatMap(slot => slot.bookings
    .filter(person => person.simulated || person.sent)
    .map(person => ({ slot, person, ready: confirmed(person, slot.price_cents) })))
    .filter(({ ready, person }) => ready || receipt !== person.id)
    .sort((a, b) => Number(a.ready) - Number(b.ready) || Date.parse(a.slot.starts_at) - Date.parse(b.slot.starts_at))
  const messages = history.filter(entry => entry.person.simulated && (entry.status === 'refused' || entry.refund || entry.removedSeries))
  if (reservations.length === 1 && !reservations[0].ready && !messages.length) {
    const { slot, person } = reservations[0]
    return <div data-inbox=""><PaiementEssai inline slot={slot} person={person} act={act} review={review} /></div>
  }
  return <>
    {messages.length > 0 && <section className={styles.inbox} aria-label="Suivi de mes demandes">
      <h3>Suivi de mes demandes</h3>
      <ul>{messages.map(({ slot, person, status, reason, refund }) => <li key={person.id}>
        <strong>{slot.title} · {person.reference}</strong>
        <p>{status === 'refused' && 'Demande refusée · '}{reason}</p>
        {refund && <p>L’organisateur doit examiner le remboursement. Aucun remboursement automatique.</p>}
      </li>)}</ul>
    </section>}
    {reservations.length > 0 && <section data-inbox="" className={styles.inbox} aria-label="Mes réservations d’essai">
      <h3>Mes réservations d’essai</h3>
      <ul>
        {reservations.map(({ slot, person, ready }) => {
          const { day, start, end, price } = formatSession(slot)
          const payment = person.payment ?? 'sur_place'
          const asking = confirming === person.id
          if (!ready) return <li key={person.id} className={styles.resume}>
            <PaiementEssai inline slot={slot} person={person} act={act} review={review} />
          </li>
          return <li key={person.id}>
            <h4>{slot.title} · {slot.audience}</h4>
            <time dateTime={slot.starts_at}>{day} · {start} – {end}</time>
            <p>{person.first_name} {person.last_name} · {person.reference}</p>
            <p className={styles.payment}>Réservation confirmée · {slot.price_cents
              ? <>{price} · {paymentLabels[payment]} · {person.paid ? 'Payé' : 'À régler sur place'}</> : 'Gratuit'}</p>
            {person.sent && receipt !== person.id && <p>Confirmation et QR code envoyés en simulation.</p>}
            {asking && <p role="status">L’annulation libérera cette place et invalidera le QR code.
              {person.paid && ' L’organisateur devra examiner le remboursement.'}</p>}
            <div className={styles.actions}>
              {!asking && receipt !== person.id && <a className={buttons.action} target="_blank" rel="noopener noreferrer"
                href={ticketPath(person.ticketId ?? person.id, true)}>
                Ouvrir ma réservation<span className="sr-only"> (nouvel onglet)</span>
              </a>}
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
    </section>}
  </>
}
