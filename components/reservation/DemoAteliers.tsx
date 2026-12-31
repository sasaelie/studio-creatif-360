'use client'

import { useRef, useState } from 'react'
import { collision, demoPayments, demoSeries, demoSessions, demoSummary, type DemoSession } from '@/lib/demo-sessions'
import type { SeriesActions } from '@/lib/organiser'
import { brusselsDate } from '@/lib/calendar-dates'
import { demoParticipant, sameParticipant, updateBooking, withBookings } from '@/lib/demo-bookings'
import { sampleHash } from '@/lib/ticket'
import { readSchedule, seriesDates } from '@/lib/series'
import { formatSession, type BookingStatus, type Payment, type Workshop } from '@/lib/workshop-types'
import GestionAteliers from './GestionAteliers'
import Planning from './Planning'
import styles from './DemoAteliers.module.css'

const conflict = 'Ce créneau est déjà occupé. Choisissez un autre horaire.'

export default function DemoAteliers({ today, organiser }: { today: string; organiser: boolean }) {
  const [organising, setOrganising] = useState(organiser)
  const [sessions, setSessions] = useState(() => demoSessions(today))
  const [notice, setNotice] = useState<{ text: string; error?: boolean }>()
  const [selectedDate, setSelectedDate] = useState<string>()
  const [revision, setRevision] = useState<string>()
  const [sent, setSent] = useState<{ workshop: string; registration: string }>()
  const dates = seriesDates(today)
  const current = useRef(sessions)

  function update(next: DemoSession[]) {
    // Deux actions rapprochées doivent voir le même décompte avant le prochain rendu.
    current.current = next
    setSessions(next)
  }

  function book(session: Workshop, payment: Payment, form: FormData): BookingStatus {
    const slot = current.current.find(item => item.id === session.id)
    if (!slot || slot.state !== 'open' || Date.parse(slot.starts_at) <= Date.now()) return 'closed'
    if (!slot.payments?.includes(payment)) return 'invalid'
    const person = demoParticipant(form, payment)
    if (!person) return 'invalid'
    const prior = slot.bookings.find(entry => entry.id === person.id)
    if (prior) return sameParticipant(prior, person) && prior.payment === payment ? 'booked' : 'invalid'
    if (!slot.remaining) return 'full'
    if (slot.bookings.some(entry => sameParticipant(entry, person))) return 'duplicate'
    update(current.current.map(item => item === slot ? withBookings(slot, [person, ...slot.bookings]) : item))
    setSelectedDate(brusselsDate(slot.starts_at))
    return 'booked'
  }

  function review(registration: string) {
    setNotice(undefined)
    setOrganising(true)
    requestAnimationFrame(() => {
      const person = document.querySelector<HTMLElement>('[data-registration="' + CSS.escape(registration) + '"]')
      const roster = person?.closest('details')
      if (!person || !roster) return
      roster.open = true
      person.querySelector('summary')?.focus({ preventScroll: true })
      person.scrollIntoView({ block: 'center' })
    })
  }

  async function publish(data: FormData) {
    const series = readSchedule(data, dates, demoPayments)
    if (!series) {
      setNotice({ text: 'Vérifiez les dates, les horaires et les règlements acceptés.', error: true })
      return
    }
    const seriesId = crypto.randomUUID()
    const created = series.flatMap((day, index) => demoSeries(day, seriesId + '-' + index, seriesId))
    if (Date.parse(created[0].starts_at) <= Date.now()) {
      setNotice({ text: 'Choisissez une date et une heure à venir.', error: true })
      return
    }
    if (created.some(slot => collision(slot, current.current))) {
      setNotice({ text: 'Une séance chevauche un autre atelier. Aucune date n’a été ajoutée.', error: true })
      return
    }
    update([...created, ...current.current])
    const result = series[0].closed ? 'en brouillon' : created.length > 1 ? 'publiées' : 'publiée'
    setNotice({ text: created.length + (created.length > 1 ? ' séances ' : ' séance ') + result + '.' })
    setSelectedDate(series[0].date)
    setRevision(crypto.randomUUID())
  }

  function replace(slot: DemoSession) {
    update(current.current.map(item => item.id === slot.id ? slot : item))
    setSelectedDate(brusselsDate(slot.starts_at))
  }

  const deleteSeries: SeriesActions['deleteSeries'] = async (id, version, _day, confirmed) => {
    const slot = current.current.find(item => item.id === id)
    if (!slot || !confirmed) return 'error'
    if (demoSummary(current.current, id)?.version !== version) return 'changed'
    const remaining = current.current.filter(item => item.series_id !== slot.series_id)
    update(remaining)
    if (sent && !remaining.some(item => item.id === sent.workshop)) setSent(undefined)
    setSelectedDate(brusselsDate(slot.starts_at))
    setRevision(crypto.randomUUID())
    setNotice({ text: 'Atelier supprimé. Toutes ses dates ont été retirées du calendrier.' })
    return 'deleted'
  }

  async function manage(data: FormData) {
    const slot = current.current.find(item => item.id === data.get('id'))
    const operation = String(data.get('action'))
    if (slot && (operation === 'close' || operation === 'open')) {
      const opening = operation === 'open'
      if (opening && collision(slot, current.current)) {
        setNotice({ text: conflict, error: true })
        return
      }
      replace({ ...slot, state: opening ? 'open' : 'closed' })
      setNotice({ text: opening ? 'Séance visible dans le calendrier.' : 'Inscriptions fermées.' })
      return
    }
    const next = slot && data.get('confirm') === 'yes' && updateBooking(slot, String(data.get('booking')), operation)
    if (!next) {
      console.warn('[DemoAteliers.tsx > manage] Opération impossible, action reçue', operation)
      setNotice({ text: 'Cette inscription est indisponible.', error: true })
      return
    }
    replace(next)
    setNotice({ text: operation === 'paid' ? 'Règlement confirmé. Vous pouvez envoyer la réservation.' : 'Place libérée.' })
  }

  function deliver(workshop: string, registration: string) {
    const slot = current.current.find(item => item.id === workshop)
    const next = slot && updateBooking(slot, registration, 'send')
    if (!next) {
      console.warn('[DemoAteliers.tsx > deliver] Envoi impossible, séance trouvée', Boolean(slot))
      setNotice({ text: 'Vérifiez le règlement de cette inscription.', error: true })
      return
    }
    replace(next)
    setSent({ workshop, registration })
    setNotice({ text: 'Envoi simulé. La réservation se trouve dans « Participer ».' })
  }

  const recipientSlot = sessions.find(slot => slot.id === sent?.workshop)
  const recipient = recipientSlot?.bookings.find(person => person.id === sent?.registration)
  const feedback = notice && <p role={notice.error ? 'alert' : 'status'} className={styles.feedback}>{notice.text}</p>
  return <div data-demo="" data-organising={organising} className={styles.demo}>
    <div className={styles.header}>
      <p><strong>Essai fictif</strong> · Aucune réservation réelle. Recharger la page efface vos essais.</p>
      <div role="group" aria-label="Essayer la réservation" className={styles.tabs}>
        <button type="button" aria-pressed={!organising} onClick={() => { setOrganising(false); setNotice(undefined) }}>Participer</button>
        <button type="button" aria-pressed={organising} onClick={() => setOrganising(true)}>Organiser</button>
      </div>
    </div>
    {organising ? <GestionAteliers today={today} sessions={sessions.map(slot => ({
      ...slot, closed: slot.state !== 'open', draft: slot.state === 'draft',
    }))} initial="adultes" available={demoPayments} publish={publish} manage={manage}
      loadSeries={async id => demoSummary(current.current, id)} deleteSeries={deleteSeries}
      simulateDelivery={deliver} selectedDate={selectedDate} revision={revision} notice={feedback} error={notice?.error} /> : <>
      {recipientSlot && recipient && <div className={styles.feedback} data-inbox="">
        <strong>Dernière réservation reçue · {recipient.first_name} {recipient.last_name}</strong>
        <p>{recipientSlot.title} · {formatSession(recipientSlot).day}</p>
        <a target="_blank" rel="noopener noreferrer" href={'/reservation/billet#' + sampleHash({ ...recipientSlot, paid: Boolean(recipient.paid),
          payment: recipient.payment ?? 'sur_place' }, recipient.reference)}>Ouvrir ma réservation<span className="sr-only"> (nouvel onglet)</span></a>
      </div>}
      <Planning today={today} sessions={sessions.filter(slot => slot.state === 'open')}
        onDemo={book} onReview={review} contact={{ iban: '', paypal: '', whatsapp: '' }} />
    </>}
  </div>
}
