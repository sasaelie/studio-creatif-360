'use client'

import { useState } from 'react'
import { addDays, suggestedEnd, timeError, type DateLimits } from '@/lib/series'
import admin from '@/app/admin/Admin.module.css'
import styles from './Horaires.module.css'

type Hours = { time: string; end?: string }
type Day = Hours & { active: boolean; edited?: boolean }
type Props = {
  dates: DateLimits
  date?: string
  duration: number
  multiple: boolean
  onMode: (multiple: boolean) => void
}

const weekday = new Intl.DateTimeFormat('fr-BE', { weekday: 'long', day: 'numeric', month: 'short', timeZone: 'UTC' })

function Interval({ duration, value, onChange, offset }: {
  duration: number
  value: Hours
  onChange: (hours: Hours) => void
  offset?: number
}) {
  const suffix = offset === undefined ? '' : '-' + offset
  // Tant que la fin n’a pas été choisie, elle suit l’heure de début et le tarif du groupe.
  const end = value.end ?? suggestedEnd(value.time, duration)
  const error = value.time && end && timeError(value.time, end)
  const message = error ? 'horaire-erreur' + suffix : undefined
  return <div className={styles.range}>
    <div className={admin.field}>
      <label htmlFor={'time' + suffix}>Début</label>
      <input id={'time' + suffix} name={'time' + suffix} type="time" min="08:00" max="21:00" required
        aria-describedby={message} value={value.time} onChange={event => onChange({ ...value, time: event.target.value })} />
    </div>
    <div className={admin.field}>
      <label htmlFor={'end' + suffix}>Fin</label>
      <input id={'end' + suffix} name={'end' + suffix} type="time" required value={end}
        aria-invalid={Boolean(error)} aria-describedby={message} onChange={event => onChange({ ...value, end: event.target.value })} />
    </div>
    {error && <p role="alert" id={message}>{error}</p>}
  </div>
}

export default function Horaires({ dates, date, duration, multiple, onMode }: Props) {
  const [anchor, setAnchor] = useState(date && date >= dates.minimum && date <= dates.maximum ? date : dates.minimum)
  const [days, setDays] = useState<Day[]>(() =>
    Array.from({ length: 7 }, (_, index) => ({ active: index === 0, time: '14:00' })))
  const selected = days.filter(day => day.active)
  const dayLabels = anchor && Number.isFinite(Date.parse(anchor)) ?
    days.map((_, index) => weekday.format(new Date(addDays(anchor, index)))) : []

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
        value={anchor} onChange={event => setAnchor(event.target.value)} />
    </div>
    {!multiple ? <>
      <Interval value={days[0]} duration={duration} onChange={hours => update(0, { ...hours, edited: true })} />
      {dayLabels[0] && days[0].time && !timeError(days[0].time, days[0].end ?? suggestedEnd(days[0].time, duration)) &&
        <p className={styles.summary}>{dayLabels[0]} · {days[0].time} – {days[0].end ?? suggestedEnd(days[0].time, duration)}</p>}
    </> :
      dayLabels.length > 0 && <>
        <div className={styles.selection}>
          <span>Choisissez vos jours sur les sept dates suivantes.</span>
          <button type="button" disabled={selected.length === days.length}
            onClick={() => setDays(days.map(day => day.active ? day : enable(day)))}>Toute la semaine</button>
        </div>
        {days.map((day, index) => <div key={index} role="group" aria-labelledby={'jour-' + index}
          className={styles.day} data-on={day.active}>
          <label>
            <input type="checkbox" name="days" value={index} checked={day.active}
              onChange={event => update(index, event.target.checked ? enable(day) : { active: false })} />
            <span id={'jour-' + index}>{dayLabels[index]}</span>
            {!day.active && <small>Pas de cours</small>}
          </label>
          {day.active && <Interval offset={index} value={day} duration={duration}
            onChange={hours => update(index, { ...hours, edited: true })} />}
        </div>)}
        {!selected.length && <p role="alert">Choisissez au moins un jour de cours.</p>}
      </>}
  </fieldset>
}
