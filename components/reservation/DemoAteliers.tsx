'use client'

import { useRef, useState } from 'react'
import { collision, demoPayments, demoSeries, demoSessions, type DemoSession } from '@/lib/demo-sessions'
import { readSeries, seriesDates } from '@/lib/series'
import { formatSession, type BookingStatus, type Payment, type Workshop } from '@/lib/workshop-types'
import AtelierForm from './AtelierForm'
import Planning from './Planning'
import styles from './DemoAteliers.module.css'

const conflict = 'Ce créneau est déjà occupé. Choisissez un autre horaire.'
const actions = { open: 'Fermer les inscriptions', closed: 'Rouvrir les inscriptions', draft: 'Publier la séance' }

export default function DemoAteliers({ today }: { today: string }) {
  const [organising, setOrganising] = useState(false)
  const [sessions, setSessions] = useState(() => demoSessions(today))
  const [notice, setNotice] = useState<{ text: string; error?: boolean; id?: string }>()
  const dates = seriesDates(today)
  const current = useRef(sessions)

  function update(next: DemoSession[]) {
    // Deux actions rapprochées doivent voir le même décompte avant le prochain rendu.
    current.current = next
    setSessions(next)
  }

  function book(session: Workshop, payment: Payment): BookingStatus {
    const slot = current.current.find(item => item.id === session.id)
    if (!slot || slot.state !== 'open' || Date.parse(slot.starts_at) <= Date.now()) return 'closed'
    if (!slot.payments?.includes(payment)) return 'invalid'
    if (!slot.remaining) return 'full'
    update(current.current.map(item => item === slot ? { ...slot, remaining: slot.remaining - 1 } : item))
    return 'booked'
  }

  async function publish(data: FormData) {
    const series = readSeries(data, dates, demoPayments)
    if (!series) {
      setNotice({ text: 'Vérifiez les dates, les horaires et les règlements acceptés.', error: true })
      return
    }
    const created = demoSeries(series, 'atelier-' + current.current.length)
    if (Date.parse(created[0].starts_at) <= Date.now()) {
      setNotice({ text: 'Choisissez une date et une heure à venir.', error: true })
      return
    }
    if (created.some(slot => collision(slot, current.current))) {
      setNotice({ text: 'Une séance chevauche un autre atelier. Aucune date n’a été ajoutée.', error: true })
      return
    }
    update([...created, ...current.current])
    const result = series.closed ? 'en brouillon' : series.count > 1 ? 'publiées' : 'publiée'
    setNotice({ text: series.count + (series.count > 1 ? ' séances ' : ' séance ') + result + '.' })
  }

  function toggle(slot: DemoSession) {
    const opening = slot.state !== 'open'
    if (opening && collision(slot, current.current)) {
      setNotice({ text: conflict, error: true, id: slot.id })
      return
    }
    update(current.current.map(item => item.id === slot.id ? { ...item, state: opening ? 'open' : 'closed' } : item))
    setNotice({ text: opening ? 'Séance visible dans le calendrier.' : 'Inscriptions fermées.', id: slot.id })
  }

  const feedback = notice && <p role={notice.error ? 'alert' : 'status'} className={styles.feedback}>{notice.text}</p>
  return <div data-demo="" className={styles.demo}>
    <div className={styles.header}>
      <p><strong>Essai fictif</strong> · Aucune réservation réelle. Recharger la page efface vos essais.</p>
      <div role="group" aria-label="Essayer la réservation" className={styles.tabs}>
        <button type="button" aria-pressed={!organising} onClick={() => { setOrganising(false); setNotice(undefined) }}>Participer</button>
        <button type="button" aria-pressed={organising} onClick={() => setOrganising(true)}>Organiser</button>
      </div>
    </div>
    {organising ? <div className={styles.manage}>
      <AtelierForm initial="adultes" action={publish} dates={dates} available={demoPayments} />
      {!notice?.id && feedback}
      <h3>Les séances de l’atelier</h3>
      {sessions.map(slot => {
        const { day, start, end, price } = formatSession(slot)
        const count = slot.capacity - slot.remaining
        return <article className={styles.session} data-demo-session={slot.id} key={slot.id}>
          <div>
            <time dateTime={slot.starts_at}>{day} · {start} – {end}</time>
            <h4>{slot.title} · {slot.audience}</h4>
            <p>{price} · {count} {count > 1 ? 'inscrits' : 'inscrit'} sur {slot.capacity}
              {slot.state === 'draft' ? ' · Brouillon' : slot.state === 'closed' ? ' · Fermée' : ''}</p>
          </div>
          <button type="button" onClick={() => toggle(slot)}>{actions[slot.state]}
            <span className="sr-only"> pour {slot.title} le {day} à {start}</span>
          </button>
          {notice?.id === slot.id && feedback}
        </article>
      })}
    </div> : <Planning today={today} sessions={sessions.filter(slot => slot.state === 'open')}
      onDemo={book} contact={{ iban: '', paypal: '', whatsapp: '' }} />}
  </div>
}
