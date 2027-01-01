'use client'

import { useEffect, useRef, useState, type MutableRefObject } from 'react'
import { demoParticipant, sameParticipant, withBookings } from '@/lib/demo-bookings'
import type { DemoSession } from '@/lib/demo-sessions'
import { archived, defaultLimits, startPayment, transition, type DemoHistory, type Operation } from '@/lib/demo-payment'
import type { BookingStatus, Payment, Workshop } from '@/lib/workshop-types'
import { useDemoTickets } from './demo-tickets'

type Options = {
  sessions: DemoSession[]
  current: MutableRefObject<DemoSession[]>
  replace: (slot: DemoSession) => void
  message: (text?: string) => void
}

export default function usePaiementsEssai({ current, sessions, replace, message }: Options) {
  const [history, setHistory] = useState<DemoHistory[]>([])
  const [receipt, setReceipt] = useState<string>()
  const [cancelled, setCancelled] = useState<string>()
  const [limits, setLimits] = useState(defaultLimits)
  const [retry, setRetry] = useState<DemoHistory>()
  useDemoTickets(sessions)

  function book(session: Workshop, payment: Payment, form: FormData): BookingStatus {
    const slot = current.current.find(item => item.id === session.id)
    const now = Date.now()
    if (!slot || slot.state !== 'open' || Date.parse(slot.starts_at) <= now) return 'closed'
    if (!slot.payments?.includes(payment) || form.getAll('workshop').length !== 1 || form.get('workshop') !== slot.id ||
        form.getAll('payment').length !== 1 || form.get('payment') !== payment ||
        form.get('minor') !== (slot.audience === 'enfants' ? 'yes' : 'no')) return 'invalid'
    const person = demoParticipant(form, payment)
    if (!person) return 'invalid'
    const prior = slot.bookings.find(entry => entry.id === person.id)
    if (prior) return sameParticipant(prior, person) && prior.payment === payment ? 'booked' : 'invalid'
    if (!slot.remaining) return 'full'
    if (slot.bookings.some(entry => sameParticipant(entry, person))) return 'duplicate'
    const request = startPayment(person, slot, limits, now)
    replace(withBookings(slot, [request, ...slot.bookings]))
    setRetry(undefined)
    message()
    return 'booked'
  }

  function act(workshop: string, registration: string, event: Operation) {
    // Relire au clic, y compris si un second appui arrive avant le prochain rendu.
    const slot = current.current.find(item => item.id === workshop)
    const person = slot?.bookings.find(entry => entry.id === registration)
    if (!slot || !person) return
    const outcome = transition(person, slot, event, limits, Date.now())
    if (!outcome) return
    if ('person' in outcome) {
      replace(withBookings(slot, slot.bookings.map(entry => entry === person ? outcome.person : entry)))
      if (event.type === 'paid') message('Règlement confirmé pour ' + person.first_name + ' · ' + person.reference +
        '. Envoi simulé. La réservation et le QR code sont disponibles dans « Participants ».')
      else if (event.type === 'send') message('Envoi simulé. La réservation se trouve dans « Participants ».')
      else if (event.type === 'request-proof') message('Demande de justificatif transmise. La place reste retenue.')
      else message()
      return
    }
    const { status, reason } = outcome
    const closed = archived(slot, person, status, reason)
    replace(withBookings(slot, slot.bookings.filter(entry => entry !== person)))
    setHistory(previous => [closed, ...previous])
    if (receipt === registration) setCancelled(registration)
    if (status === 'paypal-refused') setRetry(closed)
    message(status === 'refused' ? 'Demande refusée. La place a été libérée.' : reason)
  }

  // Un seul réveil pour l'ensemble des créneaux, même en changeant d’onglet.
  const latest = useRef(act)
  useEffect(() => { latest.current = act })
  useEffect(() => {
    const waiting = sessions.flatMap(slot => slot.bookings.flatMap(person => person.expiresAt
      ? [{ slot: slot.id, registration: person.id, expiresAt: person.expiresAt }] : []))
    if (!waiting.length) return
    const expire = () => {
      for (const item of waiting) {
        if (item.expiresAt <= Date.now()) latest.current(item.slot, item.registration, { type: 'expire' })
      }
    }
    const first = Math.min(...waiting.map(item => item.expiresAt))
    const timer = window.setTimeout(expire, Math.max(0, first - Date.now()) + 10)
    document.addEventListener('visibilitychange', expire)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', expire)
    }
  }, [sessions])

  function dropSeries(slots: DemoSession[]) {
    const removed = slots.flatMap(slot => slot.bookings.map(person => ({
      ...archived(slot, person, 'cancelled', 'L’atelier a été supprimé. Votre réservation est annulée.'),
      removedSeries: true,
    })))
    setHistory(previous => [...removed, ...previous])
  }

  return { act, book, history, receipt, setReceipt, cancelled, limits, setLimits, retry, dropSeries }
}
