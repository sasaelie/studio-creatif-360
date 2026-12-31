import { site } from '@/data/site'
import { seedBookings } from './demo-bookings'
import type { Participant, SeriesSummary } from './organiser'
import { calendarPeriod } from './calendar-dates'
import { addDays, type Series } from './series'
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
    version: JSON.stringify(group.map(slot => [slot.id, slot.state, slot.bookings.map(person => [person.id, person.paid])])),
    dates: group.map(slot => ({
      starts_at: slot.starts_at, minutes: slot.minutes, bookings: slot.bookings.length,
      paid: slot.bookings.filter(person => person.paid).length,
    })),
  }
}

export function collision(candidate: DemoSession, sessions: DemoSession[]) {
  const start = Date.parse(candidate.starts_at)
  return sessions.some(other => {
    if (other.id === candidate.id || (other.state !== 'open' && other.remaining === other.capacity)) return false
    const existing = Date.parse(other.starts_at)
    return existing < start + candidate.minutes * 60_000 && existing + other.minutes * 60_000 > start
  })
}

export function demoSessions(today: string) {
  const monday = calendarPeriod(today, 'week').next
  function samples(day: number, time: string, remaining: number[], audience: Workshop['audience'] = 'adultes') {
    const rate = audience === 'enfants' ? 'child' : 'adult'
    const group = demoSeries({
      title: 'Atelier de couture', audience, date: addDays(monday, day), time,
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
