import type { Workshop } from './workshop-types'

const brussels = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Brussels' })
const day = new Intl.DateTimeFormat('fr-BE', { timeZone: 'UTC', dateStyle: 'full' })
const month = new Intl.DateTimeFormat('fr-BE', { timeZone: 'UTC', month: 'long', year: 'numeric' })
const week = new Intl.DateTimeFormat('fr-BE', { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric' })

export function brusselsDate(instant: Date | string) {
  return brussels.format(new Date(instant))
}

// Après conversion à Bruxelles, calculer sur des dates civiles. Un changement
// d’heure ne doit ni répéter un dimanche ni décaler les séances du lundi.
export function calendarDay(date: string) {
  return day.format(new Date(date))
}

function shift(date: string, days: number, months = 0) {
  const result = new Date(date)
  result.setUTCMonth(result.getUTCMonth() + months, result.getUTCDate() + days)
  return result.toISOString().slice(0, 10)
}

function mondayIndex(date: string) {
  return (new Date(date).getUTCDay() + 6) % 7
}

export type CalendarView = 'week' | 'month'

export function calendarPeriod(cursor: string, view: CalendarView) {
  const monthly = view === 'month'
  const first = monthly ? cursor.slice(0, 8) + '01' : shift(cursor, -mondayIndex(cursor))
  const next = monthly ? shift(first, 0, 1) : shift(first, 7)
  const last = shift(next, -1)
  const length = monthly ? Number(last.slice(-2)) : 7
  return {
    first, last, next,
    previous: monthly ? shift(first, 0, -1) : shift(first, -7),
    // Les versions d’Intl de Node et du navigateur diffèrent sur les espaces fines entre deux années.
    title: monthly ? month.format(new Date(first)) : week.formatRange(new Date(first), new Date(last)).replace(/\s+/g, ' '),
    offset: mondayIndex(first),
    dates: Array.from({ length }, (_, index) => shift(first, index)),
  }
}

export type Activity = {
  key: string
  firstDate: string
  sessions: Workshop[]
  byDate: Map<string, Workshop[]>
}

export function groupActivities(sessions: Workshop[], today: string) {
  const activities = new Map<string, Activity>()
  const ordered = sessions.slice().sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at))
  for (const session of ordered) {
    const date = brusselsDate(session.starts_at)
    if (date < today) continue
    // Une même appellation peut désigner des programmes ou des tarifs différents.
    const key = JSON.stringify([session.audience, session.title, session.price_cents,
      session.description ?? '', session.materials ?? ''])
    let activity = activities.get(key)
    if (!activity) {
      activity = { key, firstDate: date, sessions: [], byDate: new Map() }
      activities.set(key, activity)
    }
    activity.sessions.push(session)
    const slots = activity.byDate.get(date) ?? []
    slots.push(session)
    activity.byDate.set(date, slots)
  }
  return Array.from(activities.values())
}
