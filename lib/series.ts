import { site } from '@/data/site'
import { isPayment, type Payment } from './workshop-types'

export type DateLimits = { minimum: string; maximum: string }

export function seriesDates(today: string): DateLimits {
  return { minimum: today, maximum: addDays(today, 365) }
}

export function addDays(day: string, days: number) {
  // Les dates civiles se répètent à la même heure locale malgré le changement d’heure.
  return new Date(Date.parse(day) + days * 86400000).toISOString().slice(0, 10)
}

export function readSeries(data: FormData, limits: DateLimits, available: Payment[]) {
  const field = (name: string) => {
    const values = data.getAll(name)
    return values.length === 1 && typeof values[0] === 'string' ? values[0].trim() : ''
  }
  const title = field('title')
  const audience = field('audience')
  const date = field('date')
  const time = field('time')
  const count = Number(field('weeks'))
  const minutes = Number(field('minutes'))
  const capacity = Number(field('capacity'))
  const price = /^(\d{1,3})(?:[,.](\d{1,2}))?$/.exec(field('price'))
  const payments = data.getAll('payments')
  if (title.length < 3 || title.length > 100 || /[\x00-\x1f]/.test(title) ||
      (audience !== 'enfants' && audience !== 'adultes') || !price ||
      !Number.isInteger(minutes) || minutes < 30 || minutes > 240 ||
      !Number.isInteger(capacity) || capacity < 1 || capacity > site.groupCapacity ||
      !Number.isInteger(count) || count < 1 || count > 52 ||
      !/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(Date.parse(date)) ||
      date < limits.minimum || addDays(date, 0) !== date || addDays(date, (count - 1) * 7) > limits.maximum ||
      !/^\d{2}:[0-5]\d$/.test(time) || time < '08:00' || time > '21:00' ||
      !payments.length || payments.length !== new Set(payments).size ||
      !payments.every((value): value is Payment => isPayment(value) && available.includes(value))) return null
  const priceCents = Number(price[1]) * 100 + Number((price[2] ?? '').padEnd(2, '0'))
  if (priceCents > 50000) return null
  return { title, audience: audience as 'adultes' | 'enfants', date, time, minutes, capacity, priceCents,
    count, closed: field('visibility') === 'draft', payments }
}

export type Series = NonNullable<ReturnType<typeof readSeries>>
