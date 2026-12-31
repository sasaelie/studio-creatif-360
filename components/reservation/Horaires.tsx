'use client'

import { useMemo, useState, type ReactNode } from 'react'
import { calendarDay } from '@/lib/calendar-dates'
import type { AdminWorkshop } from '@/lib/organiser'
import { intervalError, occupiedHours, suggestStart } from '@/lib/schedule-check'
import { addDays, suggestedEnd, type DateLimits } from '@/lib/series'
import admin from '@/app/admin/Admin.module.css'
import styles from './Horaires.module.css'

type Hours = { time: string; end?: string }
type Day = Hours & { active: boolean; edited?: boolean }
type Props = {
  dates: DateLimits
  date: string
  sessions: AdminWorkshop[]
  weeks: number
  children: ReactNode
  duration: number
  multiple: boolean
  onMode: (multiple: boolean) => void
}

const weekday = new Intl.DateTimeFormat('fr-BE', { weekday: 'long', day: 'numeric', month: 'short', timeZone: 'UTC' })
const shortDate = new Intl.DateTimeFormat('fr-BE', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })

function Interval({ duration, value, onChange, offset, error }: {
  duration: number
  value: Hours
  onChange: (hours: Hours) => void
  offset?: number
  error: string
}) {
  const suffix = offset === undefined ? '' : '-' + offset
  // Tant que la fin n’a pas été choisie, elle suit l’heure de début et le tarif du groupe.
  const end = value.end ?? suggestedEnd(value.time, duration)
  const message = error ? 'horaire-erreur' + suffix : undefined
  return <div className={styles.range}>
    <div className={admin.field}>
      <label htmlFor={'time' + suffix}>Début</label>
      <input id={'time' + suffix} name={'time' + suffix} type="time" min="08:00" max="21:00" required
        aria-invalid={Boolean(error)} aria-describedby={message} value={value.time} onChange={event => onChange({ ...value, time: event.target.value })} />
    </div>
    <div className={admin.field}>
      <label htmlFor={'end' + suffix}>Fin</label>
      <input id={'end' + suffix} name={'end' + suffix} type="time" required value={end}
        aria-invalid={Boolean(error)} aria-describedby={message} onChange={event => onChange({ ...value, end: event.target.value })} />
    </div>
    {error && <p role="alert" id={message}>{error}</p>}
  </div>
}

export default function Horaires({ dates, date, duration, multiple, onMode, weeks, sessions, children }: Props) {
  const [anchor, setAnchor] = useState(date)
  const [fields, setDays] = useState<Day[]>(() =>
    Array.from({ length: 7 }, (_, index) => ({ active: index === 0, time: '' })))
  const busy = useMemo(() => occupiedHours(sessions), [sessions])
  const suggestion = useMemo(() => suggestStart(busy, anchor, duration), [busy, anchor, duration])
  const days = fields.map((day, index) => index === 0 && !day.edited ? { ...day, time: suggestion } : day)
  const selected = days.filter(day => day.active)
  const validDate = anchor >= dates.minimum && anchor <= dates.maximum && anchor.length === 10
  const count = Number.isInteger(weeks) && weeks >= 1 && weeks <= 52 ? weeks : 0
  const planned = days.map((day, index) => {
    const date = validDate ? addDays(anchor, index) : ''
    const end = day.end ?? suggestedEnd(day.time, duration)
    const error = intervalError(busy, date, day.time, end, count)
    return { date, time: day.time, end, error, active: multiple ? day.active : index === 0 }
  })
  const active = planned.filter(day => day.active)
  const last = validDate && active.length && count ? addDays(active[active.length - 1].date, (count - 1) * 7) : ''
  const tooLate = last > dates.maximum
  const ready = last && !tooLate && active.every(day => day.time && day.end && !day.error)

  function update(index: number, patch: Partial<Day>) {
    setDays(previous => previous.map((slot, i) => index === i ? { ...slot, ...patch } : slot))
  }

  function enable(day: Day): Day {
    // Réutiliser l’horaire de départ uniquement pour les nouveaux jours.
    if (day.edited) return { ...day, active: true }
    const source = selected[0] ?? day
    return { time: source.time, end: source.end, active: true }
  }

  return <fieldset className={styles.hours}>
    <legend>Quand a lieu l’atelier ?</legend>
    <input type="hidden" name="mode" value={multiple ? 'multiple' : 'single'} />
    <div className={styles.mode}>
      <button type="button" aria-pressed={!multiple} onClick={() => onMode(false)}>Un jour</button>
      <button type="button" aria-pressed={multiple} onClick={() => onMode(true)}>Plusieurs jours</button>
    </div>
    <div className={admin.field}>
      <label htmlFor="date">{multiple ? 'À partir du' : 'Date'}</label>
      <input id="date" name="date" type="date" required min={dates.minimum} max={dates.maximum}
        aria-invalid={tooLate} aria-describedby={tooLate ? 'limite-dates' : undefined}
        value={anchor} onChange={event => setAnchor(event.target.value)} />
      {validDate && !suggestion && !days[0].edited && (!multiple || days[0].active) &&
        <p>Aucun horaire de {duration} h à proposer ce jour-là. Choisissez une autre date ou une séance plus courte.</p>}
    </div>
    {!multiple ? <>
      <Interval value={days[0]} duration={duration} error={planned[0].error} onChange={hours => update(0, { ...hours, edited: true })} />
    </> :
      validDate && <>
        <div className={styles.selection}>
          <span>Choisissez vos jours sur les sept dates suivantes.</span>
          <button type="button" disabled={selected.length === days.length}
            onClick={() => setDays(days.map(day => day.active ? day : enable(day)))}>Toute la semaine</button>
        </div>
        {days.map((day, index) => <div key={index} role="group" aria-labelledby={'jour-' + index}
          className={styles.day} data-on={day.active}>
          <label>
            <input type="checkbox" name="days" value={index} checked={day.active}
              aria-invalid={index === 0 && !selected.length}
              onChange={event => update(index, event.target.checked ? enable(day) : { active: false })} />
            <span id={'jour-' + index}>{weekday.format(new Date(planned[index].date))}</span>
            {!day.active && <small>Pas de cours</small>}
          </label>
          {day.active && <Interval offset={index} value={day} duration={duration} error={planned[index].error}
            onChange={hours => update(index, { ...hours, edited: true })} />}
        </div>)}
        {!selected.length && <p role="alert">Choisissez au moins un jour de cours.</p>}
      </>}
    {children}
    {tooLate && <p role="alert" id="limite-dates">La dernière séance tomberait le {calendarDay(last)}. Réduisez la série pour terminer au plus tard le {calendarDay(dates.maximum)}.</p>}
    {ready && <p className={styles.summary} role="status">{active.length * count > 1
      ? `${active.length * count} séances du ${shortDate.format(new Date(active[0].date))} au ${shortDate.format(new Date(last))}`
      : `${weekday.format(new Date(active[0].date))} · ${active[0].time} – ${active[0].end}`}</p>}
  </fieldset>
}
