import { site } from '@/data/site'
import { readCourseDetails } from './course-details'
import { isPayment, type Payment } from './workshop-types'

export type DateLimits = { minimum: string; maximum: string }

export function seriesDates(today: string): DateLimits {
  return { minimum: today, maximum: addDays(today, 365) }
}

export function addDays(day: string, days: number) {
  // Les dates civiles se répètent à la même heure locale malgré le changement d’heure.
  return new Date(Date.parse(day) + days * 86400000).toISOString().slice(0, 10)
}

function clockMinutes(time: string) {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return NaN
  return Number(time.slice(0, 2)) * 60 + Number(time.slice(3))
}

export function timeError(start: string, end: string) {
  const minutes = clockMinutes(end) - clockMinutes(start)
  if (!Number.isFinite(minutes)) return 'Indiquez les deux heures.'
  if (start < '08:00' || start > '21:00') return 'Choisissez un début entre 8 h et 21 h.'
  if (minutes <= 0) return 'La fin doit être après le début, le même jour.'
  if (minutes < 30 || minutes > 240) return 'Prévoyez entre une demi-heure et quatre heures.'
  return ''
}

export function suggestedEnd(start: string, hours: number) {
  const minutes = clockMinutes(start) + hours * 60
  if (!Number.isFinite(minutes) || minutes >= 1440) return ''
  return String(Math.floor(minutes / 60)).padStart(2, '0') + ':' + String(minutes % 60).padStart(2, '0')
}

function fieldsOf(data: FormData) {
  return (name: string) => {
    const values = data.getAll(name)
    return values.length === 1 && typeof values[0] === 'string' ? values[0].trim() : ''
  }
}

function readCourse(data: FormData, available: Payment[]) {
  const field = fieldsOf(data)
  const title = field('title')
  const audience = field('audience')
  const capacity = Number(field('capacity'))
  const price = /^(\d{1,3})(?:[,.](\d{1,2}))?$/.exec(field('price'))
  const payments = data.getAll('payments')
  const details = readCourseDetails(data)
  if (!details || title.length < 3 || title.length > 100 || /[\x00-\x1f]/.test(title) ||
      (audience !== 'enfants' && audience !== 'adultes') || !price ||
      !Number.isInteger(capacity) || capacity < 1 || capacity > site.groupCapacity ||
      !payments.length || payments.length !== new Set(payments).size ||
      !payments.every((value): value is Payment => isPayment(value) && available.includes(value))) return null
  const priceCents = Number(price[1]) * 100 + Number((price[2] ?? '').padEnd(2, '0'))
  if (priceCents > 50000) return null
  return { ...details, title, audience: audience as 'adultes' | 'enfants', capacity, priceCents, payments }
}

function readSlot(data: FormData, limits: DateLimits, offset?: number) {
  const field = fieldsOf(data)
  const anchor = field('date')
  if (!/^\d{4}-\d{2}-\d{2}$/.test(anchor) || !Number.isFinite(Date.parse(anchor)) ||
      anchor < limits.minimum || anchor > limits.maximum || addDays(anchor, 0) !== anchor) return null
  const date = addDays(anchor, offset ?? 0)
  const suffix = offset === undefined ? '' : '-' + offset
  const time = field('time' + suffix)
  const end = field('end' + suffix)
  if (timeError(time, end)) return null
  const minutes = clockMinutes(end) - clockMinutes(time)
  return { date, time, minutes }
}

function readSeries(data: FormData, limits: DateLimits, available: Payment[], offset?: number) {
  const field = fieldsOf(data)
  const course = readCourse(data, available)
  const slot = readSlot(data, limits, offset)
  const count = Number(field('weeks'))
  if (!course || !slot || !Number.isInteger(count) || count < 1 || count > 52 ||
      addDays(slot.date, (count - 1) * 7) > limits.maximum) return null
  return { ...course, ...slot, count, closed: field('visibility') === 'draft' }
}

export function readChange(data: FormData, limits: DateLimits, available: Payment[]) {
  if (!(data instanceof FormData)) return null
  const action = fieldsOf(data)('action')
  if (action === 'draft' || action === 'publish') return { action, changes: {} } as const
  if (action === 'adjust') {
    const changes = readSlot(data, limits)
    return changes && { action, changes } as const
  }
  if (action !== 'edit') return null
  const course = readCourse(data, available)
  if (!course) return null
  const { priceCents, ...rest } = course
  return { action, changes: { ...rest, price_cents: priceCents } } as const
}

export type SeriesChange = NonNullable<ReturnType<typeof readChange>>

export type Series = NonNullable<ReturnType<typeof readSeries>>

export function readSchedule(data: FormData, limits: DateLimits, available: Payment[]): Series[] | null {
  if (!(data instanceof FormData) || data.getAll('mode').length !== 1 ||
      (data.has('visibility') && (data.getAll('visibility').length !== 1 || data.get('visibility') !== 'draft'))) return null
  const mode = data.get('mode')
  const days = data.getAll('days')
  const fields = Array.from(data.keys()).filter(key => /^(?:time|end)(?:-|$)/.test(key))
  if (mode === 'single' && !days.length && fields.length === 2) {
    const only = readSeries(data, limits, available)
    return only ? [only] : null
  }
  // En cas de jour manquant ou ambigu, ne publier aucune partie du planning.
  if (mode !== 'multiple' || !days.length || days.length > 7 || new Set(days).size !== days.length ||
      fields.length !== days.length * 2 || !days.every(day => typeof day === 'string' && /^[0-6]$/.test(day))) return null
  const result = days.map(Number).sort((a, b) => a - b).map(offset => readSeries(data, limits, available, offset))
  return result.every((item): item is Series => item !== null) ? result : null
}
