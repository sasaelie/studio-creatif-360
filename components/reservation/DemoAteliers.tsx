'use client'

import { useEffect, useRef, useState } from 'react'
import { changeDemoSeries, collision, demoPayments, demoSeries, demoSessions, demoSummary, type DemoSession } from '@/lib/demo-sessions'
import type { ManageSeries, SeriesActions } from '@/lib/organiser'
import { brusselsDate } from '@/lib/calendar-dates'
import usePaiementsEssai from './usePaiementsEssai'
import ReservationsEssai from './ReservationsEssai'
import { readChange, readSchedule, seriesDates } from '@/lib/series'
import type { Payment } from '@/lib/workshop-types'
import GestionAteliers from './GestionAteliers'
import Planning from './Planning'
import styles from './DemoAteliers.module.css'

const conflict = 'Ce créneau est déjà occupé. Choisissez un autre horaire.'

type Props = {
  today: string
  organiser: boolean
  paymentExample?: boolean
  simulation?: {
    sessions: DemoSession[]
    available: Payment[]
    selectedDate?: string
    exit: () => void
  }
}

export default function DemoAteliers({ today, organiser, simulation, paymentExample }: Props) {
  const available = simulation?.available ?? demoPayments
  const [organising, setOrganising] = useState(organiser)
  const [sessions, setSessions] = useState(() => simulation?.sessions ?? demoSessions(today))
  const [notice, setNotice] = useState<{ text: string; error?: boolean; payment?: boolean }>()
  const paymentResult = useRef<HTMLParagraphElement>(null)
  const [selectedDate, setSelectedDate] = useState(simulation?.selectedDate)
  const [revision, setRevision] = useState<string>()
  const [preferredId, setPreferredId] = useState(() => selectedDate
    ? sessions.find(slot => brusselsDate(slot.starts_at) === selectedDate)?.id : undefined)
  const dates = seriesDates(today)
  const current = useRef(sessions)

  function update(next: DemoSession[]) {
    // Deux actions rapprochées doivent voir le même décompte avant le prochain rendu.
    current.current = next
    setSessions(next)
  }

  const payments = usePaiementsEssai({ current, sessions, replace,
    message: text => setNotice(text ? { text, payment: true } : undefined) })
  const { act, book, history, receipt, setReceipt, cancelled, retry, limits, setLimits } = payments

  useEffect(() => {
    // Quand la fiche se replie, laisser le résultat près du bouton « Participants ».
    if (!notice?.payment || !paymentResult.current) return
    paymentResult.current.focus({ preventScroll: true })
    paymentResult.current.scrollIntoView({ block: 'center' })
  }, [notice])

  const started = useRef(false)
  useEffect(() => {
    // Le lien direct ne vise que les exemples en mémoire de l’aperçu.
    if (!paymentExample || simulation || started.current) return
    const slot = current.current.find(item => item.remaining === 1 && item.audience === 'adultes')
    if (!slot) return
    started.current = true
    const example = new FormData()
    example.set('first', 'Camille')
    example.set('last', 'Exemple')
    example.set('minor', 'no')
    example.set('payment', 'virement')
    example.set('workshop', slot.id)
    example.set('email', 'camille@example.test')
    example.set('request', crypto.randomUUID())
    example.set('privacy', 'yes')
    book(slot, 'virement', example)
  }, [paymentExample, simulation])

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
    payments.dropSeries(current.current.filter(item => item.series_id === slot.series_id))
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
    if (!slot || data.get('confirm') !== 'yes' || (operation !== 'paid' && operation !== 'release')) {
      setNotice({ text: 'Cette inscription est indisponible.', error: true })
      return
    }
    act(slot.id, String(data.get('booking')), { type: operation })
  }

  const inbox = <ReservationsEssai sessions={sessions} act={act} history={history}
    cancel={(id, registration) => act(id, registration, { type: 'release' })} review={review} receipt={receipt} />
  const feedback = notice && !notice.payment && <p role={notice.error ? 'alert' : 'status'} className={styles.feedback}>{notice.text}</p>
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
    {notice?.payment && <p tabIndex={-1} ref={paymentResult} role="status" className={styles.feedback}>{notice.text}</p>}
    {organising && <details className={styles.limits}>
      <summary>Délais de la simulation</summary>
      <div>
        <label>Pour payer et joindre la preuve
          <select value={limits.holdMinutes} onChange={event => setLimits({ ...limits, holdMinutes: Number(event.target.value) })}>
            {[1, 5, 15, 30].map(minutes => <option key={minutes} value={minutes}>{minutes} min</option>)}
          </select>
        </label>
        <label>Rappel de vérification
          <select value={limits.reviewHours} onChange={event => setLimits({ ...limits, reviewHours: Number(event.target.value) })}>
            {[1, 24, 48, 72].map(hours => <option key={hours} value={hours}>{hours} h</option>)}
          </select>
        </label>
      </div>
      <p>Pour les prochaines demandes. Après envoi du justificatif, la place reste retenue jusqu’à votre décision, même si le virement prend plusieurs jours.</p>
    </details>}
    {organising ? <GestionAteliers today={today} sessions={sessions.map(slot => ({
      ...slot, closed: slot.state !== 'open', draft: slot.state === 'draft',
    }))} initial="adultes" available={available} publish={publish} manage={manage}
      manageSeries={manageSeries} loadSeries={async id => demoSummary(current.current, id)} deleteSeries={deleteSeries}
      simulateDelivery={(id, registration) => act(id, registration, { type: 'send' })} demoAct={act} history={history}
      selectedDate={selectedDate} revision={revision} notice={feedback} error={notice?.error} /> : <>
      {feedback}
      {!receipt && inbox}
      <Planning today={today} sessions={sessions.filter(slot => slot.state === 'open' && Date.parse(slot.starts_at) > Date.now())}
        preferredId={preferredId} cancelled={cancelled}
        demo={{ sessions, book, review, act, receipt: setReceipt, retry }} contact={{ iban: '', paypal: '', whatsapp: '' }} />
      {receipt && inbox}
    </>}
  </div>
}
