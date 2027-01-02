import { firstSewingLesson, site } from '@/data/site'
import { seedBookings } from './demo-bookings'
import type { Participant, SeriesSummary } from './organiser'
import { calendarPeriod } from './calendar-dates'
import { addDays, type Series, type SeriesChange } from './series'
import { paymentLabels, type Payment, type Workshop } from './workshop-types'

export type DemoSession = Workshop & { series_id: string; state: 'open' | 'closed' | 'draft'; bookings: Participant[] }
export const demoPayments = Object.keys(paymentLabels) as Payment[]

const brusselsHour = new Intl.DateTimeFormat('fr-BE', { timeZone: 'Europe/Brussels', hour: '2-digit' })

function startsAt(day: string, time: string) {
  // Les séances commencent entre 8 h et 21 h, après le changement d’heure.
  // Le décalage à midi vaut donc pour tous les départs du jour.
  const noon = new Date(day + 'T12:00:00Z')
  const hour = brusselsHour.formatToParts(noon).find(part => part.type === 'hour')
  const offset = Number(hour?.value) - 12
  return new Date(Date.parse(day + 'T' + time + ':00Z') - offset * 3_600_000).toISOString()
}

export function demoSeries(series: Series, id: string, seriesId = id): DemoSession[] {
  return Array.from({ length: series.count }, (_, index) => ({
    id: id + '-' + index,
    series_id: seriesId,
    title: series.title,
    description: series.description,
    materials: series.materials,
    audience: series.audience,
    starts_at: startsAt(addDays(series.date, 7 * index), series.time),
    minutes: series.minutes,
    price_cents: series.priceCents,
    capacity: series.capacity,
    remaining: series.capacity,
    bookings: [],
    payments: series.payments,
    state: series.closed ? 'draft' : 'open',
  }))
}

// Une seule création peut couvrir plusieurs jours et plusieurs semaines, même en brouillon.
export function demoSummary(sessions: DemoSession[], id: string): SeriesSummary | null {
  const anchor = sessions.find(slot => slot.id === id)
  if (!anchor) return null
  const group = sessions.filter(slot => slot.series_id === anchor.series_id)
    .sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at))
  return {
    version: JSON.stringify(group.map(slot => [
      slot.id, slot.state, slot.title, slot.description, slot.materials, slot.audience, slot.starts_at, slot.minutes, slot.capacity,
      slot.price_cents, slot.payments, slot.bookings.map(person => [person.id, person.paid, person.stage]),
    ])),
    dates: group.map(slot => ({
      starts_at: slot.starts_at, minutes: slot.minutes, bookings: slot.bookings.length,
      paid: slot.bookings.filter(person => person.paid).length,
    })),
  }
}

export function collision(candidate: DemoSession, sessions: DemoSession[], includeSeries = false) {
  const start = Date.parse(candidate.starts_at)
  return sessions.some(other => {
    if (other.id === candidate.id) return false
    if (other.state !== 'open' && !other.bookings.length && !(includeSeries && other.series_id === candidate.series_id)) return false
    const existing = Date.parse(other.starts_at)
    return existing < start + candidate.minutes * 60_000 && existing + other.minutes * 60_000 > start
  })
}

export function changeDemoSeries(sessions: DemoSession[], id: string, change: SeriesChange) {
  const anchor = sessions.find(slot => slot.id === id)
  const now = Date.now()
  const targets = sessions.filter(slot => slot.series_id === anchor?.series_id && Date.parse(slot.starts_at) > now &&
    (change.action !== 'adjust' || slot.id === id))
  if (!targets.length) return 'invalid'
  if ((change.action === 'edit' || change.action === 'adjust') && targets.some(slot => slot.bookings.length)) return 'booked'
  const edits = new Map<string, DemoSession>()
  for (const slot of targets) {
    let updated: DemoSession
    if (change.action === 'edit') {
      updated = { ...slot, ...change.changes, remaining: change.changes.capacity }
    } else if (change.action === 'adjust') {
      const { date, time, minutes } = change.changes
      updated = { ...slot, starts_at: startsAt(date, time), minutes }
      if (Date.parse(updated.starts_at) <= now) return 'invalid'
    } else {
      updated = { ...slot, state: change.action === 'draft' ? 'draft' : 'open' }
    }
    if ((change.action === 'adjust' || change.action === 'publish') && collision(updated, sessions, true)) return 'conflict'
    edits.set(slot.id, updated)
  }
  return sessions.map(slot => edits.get(slot.id) ?? slot)
}

export function demoSessions(today: string) {
  const monday = calendarPeriod(today, 'week').next
  function samples(day: number, time: string, remaining: number[], audience: Workshop['audience'] = 'adultes') {
    const rate = audience === 'enfants' ? 'child' : 'adult'
    const group = demoSeries({
      title: site.beginnerTitle, audience, date: addDays(monday, day), time,
      description: 'Apprenez à enfiler la machine et à guider le tissu pour faire vos premiers points.',
      materials: firstSewingLesson,
      capacity: site.groupCapacity, minutes: site.workshopHours[rate] * 60,
      priceCents: site.workshopFee[rate] * 100, payments: demoPayments, closed: false, count: remaining.length,
    }, 'essai-' + day + '-' + time.replace(':', ''))
    return group.map((session, index) => ({ ...session, remaining: remaining[index],
      bookings: seedBookings(session.capacity - remaining[index], session.audience, day + time.replace(':', '') + index,
        day === 0 && time === '09:00' && index === 0) }))
  }
  return [
    ...samples(0, '09:00', [3, 1, 5]),
    ...samples(0, '14:00', [2, 0, 3]),
    ...samples(2, '10:00', [1, 4, 2]),
    ...samples(4, '17:00', [0, 2, 3]),
    ...samples(5, '10:00', [3, 1, 5], 'enfants'),
  ].sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at))
}
