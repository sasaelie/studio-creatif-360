import { brusselsDate, calendarDay } from './calendar-dates'
import type { AdminWorkshop } from './organiser'
import { addDays, suggestedEnd, timeError } from './series'

const clock = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Brussels', hour: '2-digit', minute: '2-digit' })
type Busy = Map<string, { start: string; end: string }[]>

// Une séance fermée reste occupée tant qu’elle accueille des inscrits.
export function occupiedHours(sessions: AdminWorkshop[]) {
  const busy: Busy = new Map()
  for (const session of sessions) {
    if (session.closed && !session.bookings.length) continue
    const date = brusselsDate(session.starts_at)
    const start = Date.parse(session.starts_at)
    const slots = busy.get(date) ?? []
    slots.push({ start: clock.format(start), end: clock.format(start + session.minutes * 60000) })
    busy.set(date, slots)
  }
  return busy
}

function overlap(busy: Busy, date: string, start: string, end: string) {
  return busy.get(date)?.find(slot => start < slot.end && end > slot.start)
}

// Proposer 14 h, puis la plage libre la plus proche, à la demi-heure près.
export function suggestStart(busy: Busy, date: string, hours: number, now = new Date()) {
  const today = brusselsDate(now)
  if (date < today) return ''
  const lower = date === today ? clock.format(now) : ''
  for (let distance = 0; distance <= 7; distance += .5) {
    for (const hour of [14 + distance, 14 - distance]) {
      if (hour < 8 || hour > 21) continue
      const start = suggestedEnd('00:00', hour)
      const end = suggestedEnd(start, hours)
      if (start > lower && end && !overlap(busy, date, start, end)) return start
    }
  }
  return ''
}

export function intervalError(busy: Busy, date: string, start: string, end: string, weeks: number, now = new Date()) {
  if (!start || !end || !date) return ''
  const error = timeError(start, end)
  if (error) return error
  const today = brusselsDate(now)
  if (date < today || (date === today && start <= clock.format(now))) return 'Choisissez une heure de début à venir.'
  for (let week = 0; week < weeks; week++) {
    const day = addDays(date, week * 7)
    const slot = overlap(busy, day, start, end)
    if (slot) return `Le ${calendarDay(day)}, un atelier est déjà prévu de ${slot.start} à ${slot.end}.`
  }
  return ''
}
