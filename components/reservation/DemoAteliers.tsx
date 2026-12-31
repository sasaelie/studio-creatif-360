'use client'

import { useRef, useState } from 'react'
import { changeDemoSeries, collision, demoPayments, demoSeries, demoSessions, demoSummary, type DemoSession } from '@/lib/demo-sessions'
import type { ManageSeries, SeriesActions } from '@/lib/organiser'
import { brusselsDate } from '@/lib/calendar-dates'
import { demoParticipant, sameParticipant, updateBooking, withBookings } from '@/lib/demo-bookings'
import ReservationsEssai from './ReservationsEssai'
import { readChange, readSchedule, seriesDates } from '@/lib/series'
import type { BookingStatus, Payment, Workshop } from '@/lib/workshop-types'
import GestionAteliers from './GestionAteliers'
import Planning from './Planning'
import styles from './DemoAteliers.module.css'

const conflict = 'Ce créneau est déjà occupé. Choisissez un autre horaire.'

type Props = {
  today: string
  organiser: boolean
  simulation?: {
    sessions: DemoSession[]
    available: Payment[]
    selectedDate?: string
    exit: () => void
  }
}

export default function DemoAteliers({ today, organiser, simulation }: Props) {
  const available = simulation?.available ?? demoPayments
  const [organising, setOrganising] = useState(organiser)
  const [sessions, setSessions] = useState(() => simulation?.sessions ?? demoSessions(today))
  const [notice, setNotice] = useState<{ text: string; error?: boolean }>()
  const [selectedDate, setSelectedDate] = useState(simulation?.selectedDate)
  const [revision, setRevision] = useState<string>()
  const [receipt, setReceipt] = useState<string>()
  const [cancelled, setCancelled] = useState<string>()
  const [preferredId, setPreferredId] = useState(() => selectedDate
    ? sessions.find(slot => brusselsDate(slot.starts_at) === selectedDate)?.id : undefined)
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
    setPreferredId(slot.id)
    setNotice(undefined)
    return 'booked'
  }

  function cancel(workshop: string, registration: string) {
    const slot = current.current.find(item => item.id === workshop)
    const person = slot?.bookings.find(entry => entry.id === registration)
    const next = slot && (person?.simulated || person?.sent) && updateBooking(slot, registration, 'release')
    if (!next) {
      setNotice({ text: 'Cette réservation est introuvable.', error: true })
      return
    }
    replace(next)
    if (registration === receipt) setCancelled(registration)
    setNotice({ text: 'Réservation annulée. La place a été libérée.' })
  }

  function review(registration: string) {
    const slot = current.current.find(item => item.bookings.some(person => person.id === registration))
    if (!slot) return
    setSelectedDate(brusselsDate(slot.starts_at))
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
    const series = readSchedule(data, dates, available)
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
    if (!series[0].closed) setPreferredId(created[0].id)
    const result = series[0].closed ? 'en brouillon' : created.length > 1 ? 'publiées' : 'publiée'
    setNotice({ text: created.length + (created.length > 1 ? ' séances ' : ' séance ') + result + '.' })
    setSelectedDate(series[0].date)
    setRevision(crypto.randomUUID())
  }

  function replace(slot: DemoSession) {
    update(current.current.map(item => item.id === slot.id ? slot : item))
    if (slot.state === 'open') setPreferredId(slot.id)
    setSelectedDate(brusselsDate(slot.starts_at))
  }

  const manageSeries: ManageSeries = async (id, version, data) => {
    if (demoSummary(current.current, id)?.version !== version) return 'changed'
    const change = readChange(data, dates, available)
    if (!change) return 'invalid'
    const next = changeDemoSeries(current.current, id, change)
    if (typeof next === 'string') return next
    update(next)
    setNotice(undefined)
    const slot = next.find(item => item.id === id)
    if (slot) {
      setSelectedDate(brusselsDate(slot.starts_at))
      if (slot.state === 'open') setPreferredId(id)
    }
    return 'updated'
  }

  const deleteSeries: SeriesActions['deleteSeries'] = async (id, version, _day, confirmed) => {
    const slot = current.current.find(item => item.id === id)
    if (!slot || !confirmed) return 'error'
    if (demoSummary(current.current, id)?.version !== version) return 'changed'
    const remaining = current.current.filter(item => item.series_id !== slot.series_id)
    update(remaining)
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
    setNotice({ text: 'Envoi simulé. La réservation se trouve dans « Participants ».' })
  }

  const feedback = notice && <p role={notice.error ? 'alert' : 'status'} className={styles.feedback}>{notice.text}</p>
  return <div data-demo="" data-organising={organising} className={styles.demo}>
    <div className={styles.header} data-simulation={Boolean(simulation)}>
      {simulation ? <p role="status"><strong>Simulation en cours</strong> · Les inscrits sont fictifs.
        Aucun envoi, paiement ou changement du planning réel. Vos essais disparaîtront à la sortie.</p>
        : <p><strong>Essai fictif</strong> · Aucune réservation réelle. Recharger la page efface vos essais.</p>}
      <div role="group" aria-label="Essayer la réservation" className={styles.tabs}>
        <button type="button" aria-pressed={organising} onClick={() => { setOrganising(true); setNotice(undefined); setReceipt(undefined) }}>
          {simulation ? 'Organisateur fictif' : 'Organisateur'}
        </button>
        <button type="button" autoFocus={Boolean(simulation)} aria-pressed={!organising}
          onClick={() => { setOrganising(false); setNotice(undefined) }}>Participants</button>
      </div>
      {simulation && <button type="button" className={styles.exit} onClick={simulation.exit}>Terminer la simulation</button>}
    </div>
    {organising ? <GestionAteliers today={today} sessions={sessions.map(slot => ({
      ...slot, closed: slot.state !== 'open', draft: slot.state === 'draft',
    }))} initial="adultes" available={available} publish={publish} manage={manage}
      manageSeries={manageSeries} loadSeries={async id => demoSummary(current.current, id)} deleteSeries={deleteSeries}
      simulateDelivery={deliver} selectedDate={selectedDate} revision={revision} notice={feedback} error={notice?.error} /> : <>
      {feedback}
      <Planning today={today} sessions={sessions.filter(slot => slot.state === 'open' && Date.parse(slot.starts_at) > Date.now())}
        preferredId={preferredId} onReceipt={setReceipt} cancelled={cancelled}
        onDemo={book} onReview={review} contact={{ iban: '', paypal: '', whatsapp: '' }} />
      <ReservationsEssai sessions={sessions} cancel={cancel} review={review} receipt={receipt} />
    </>}
  </div>
}
