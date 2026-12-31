'use client'

import { Fragment, useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { brusselsDate, calendarDay, calendarPeriod, groupActivities, type Activity, type CalendarView } from '@/lib/calendar-dates'
import { formatSession, type Workshop } from '@/lib/workshop-types'
import styles from './CalendrierAteliers.module.css'

type Props = {
  sessions: Workshop[]
  today: string
  renderBooking: (session: Workshop) => ReactNode
  initialAudience?: Workshop['audience']
  preferredId?: string
}

const weekdays = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim']

function duration(minutes: number) {
  if (minutes < 60) return minutes + ' min'
  return Math.floor(minutes / 60) + ' h' + (minutes % 60 ? ' ' + String(minutes % 60).padStart(2, '0') : '')
}

function conditions(sessions: Workshop[]) {
  const first = sessions[0]
  const variableLength = sessions.some(s => s.minutes !== first.minutes)
  const variablePrice = sessions.some(s => s.price_cents !== first.price_cents)
  const cheapest = sessions.reduce((a, b) => a.price_cents <= b.price_cents ? a : b)
  return (variableLength ? 'Durée selon la séance' : duration(first.minutes)) + ' · ' +
    (variablePrice ? 'dès ' : '') + formatSession(cheapest).price
}

function places(count: number) {
  return count === 0 ? 'Complet' : count === 1 ? 'Dernière place' : count + ' places libres'
}

function availability(count: number) {
  return count === 0 ? 'full' : count === 1 ? 'last' : 'free'
}

function Flower() {
  return <svg aria-hidden="true" focusable="false" className={styles.flower} viewBox="-23 -23 46 46">
    <path d="M0 -7C-12 -26 12 -27 5 -8C22 -20 27 4 9 2C26 14 4 27 2 10C-6 28 -23 10 -8 4C-28 1 -14 -19 0 -7Z"
      stroke="#833455" strokeWidth="1.5" fill="#f3a5bf" />
    <circle cx="1" cy="1" r="5" fill="#ffda85" />
  </svg>
}

export default function CalendrierAteliers({ sessions, today, initialAudience, preferredId, renderBooking }: Props) {
  const groups = useMemo(() => groupActivities(sessions, today), [sessions, today])
  const preferred = preferredId && groups.find(group => group.sessions.some(slot => slot.id === preferredId))
  const initial = preferred || groups.find(group => group.sessions[0].audience === initialAudience) || groups[0]
  const [key, setKey] = useState(initial?.key)
  const [view, setView] = useState<CalendarView>('week')
  const activity = groups.find(group => group.key === key) ?? initial
  if (!activity) return <p role="status">Aucune séance à venir pour le moment.</p>

  return <div className={styles.calendar} data-calendar="">
    <div className={styles.activities} role="group" aria-label="Choisissez un atelier">
      {groups.map(group => {
        const session = group.sessions[0]
        const active = activity.key === group.key
        return <button key={group.key} type="button" className={styles.activity} aria-pressed={active}
          onClick={() => setKey(group.key)}>
          <span className={styles.audience}>{session.audience === 'enfants' ? 'Enfants' : 'Adultes'}</span>
          <strong>{session.title}</strong>
          <span className={styles.conditions}>{conditions(group.sessions)}<span className="sr-only"> par personne</span></span>
          {active && <Flower />}
        </button>
      })}
    </div>
    <Planning key={activity.key} activity={activity} view={view} setView={setView} preferredId={preferredId}
      today={today} renderBooking={renderBooking} />
  </div>
}

function Planning({ activity, view, setView, today, preferredId, renderBooking }: Pick<Props, 'today' | 'preferredId' | 'renderBooking'> & {
  activity: Activity
  view: CalendarView
  setView: (view: CalendarView) => void
}) {
  const [cursor, setCursor] = useState(() => {
    const preferred = preferredId && activity.sessions.find(slot => slot.id === preferredId)
    return preferred ? brusselsDate(preferred.starts_at) : activity.firstDate
  })
  const [choice, setChoice] = useState<{ date: string; sessionId?: string }>()
  const period = calendarPeriod(cursor, view)
  const monthly = view === 'month'
  const visible = period.dates.filter(date => activity.byDate.has(date))
  const dates = Array.from(activity.byDate.keys())
  const hasSeats = (date: string) => activity.byDate.get(date)?.some(slot => slot.remaining > 0)
  const openDates = dates.filter(hasSeats)
  const nearby = openDates.find(date => date > period.last) ?? openDates[openDates.length - 1] ??
    dates.find(date => date > period.last) ?? dates[dates.length - 1]
  const slots = choice && activity.byDate.get(choice.date)
  const selected = slots?.find(slot => slot.id === choice?.sessionId)
  const gesture = useRef<{ id: number; x: number; y: number }>()
  const dragged = useRef(false)
  const times = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const target = times.current
    // Garder le jour choisi en vue si les horaires sont déjà lisibles.
    if (!target || target.getBoundingClientRect().bottom <= window.innerHeight) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    target.scrollIntoView({ block: 'center', behavior: reduce ? 'instant' : 'smooth' })
  }, [choice?.date])

  function move(date: string) {
    setCursor(date < today ? today : date)
    setChoice(undefined)
  }

  function changeView(next: CalendarView) {
    if (view === next) return
    // Garder la séance visible, même si sa semaine chevauche deux mois.
    setCursor(choice?.date ?? (activity.byDate.has(cursor) ? cursor : visible.find(hasSeats) ?? visible[0] ?? cursor))
    setView(next)
  }

  function chooseDay(date: string, sessions: Workshop[]) {
    if (choice?.date === date) return
    // Présélectionner uniquement au clic. Une mise à jour des places doit
    // laisser la confirmation de la séance réservée à l’écran.
    const open = sessions.filter(slot => slot.remaining > 0)
    if (open.length) setChoice({ date, sessionId: open.length === 1 ? open[0].id : undefined })
  }

  function startSwipe(event: PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary || event.button !== 0) {
      gesture.current = undefined
      return
    }
    dragged.current = false
    gesture.current = { id: event.pointerId, x: event.clientX, y: event.clientY }
    const target = event.target as Element
    target.setPointerCapture(event.pointerId)
  }

  function endSwipe(event: PointerEvent<HTMLDivElement>) {
    const origin = gesture.current
    gesture.current = undefined
    if (origin?.id !== event.pointerId) return
    const dx = event.clientX - origin.x
    const dy = event.clientY - origin.y
    dragged.current = Math.hypot(dx, dy) > 10
    if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy) * 1.5) return
    if (dx < 0) move(period.next)
    else if (period.first > today) move(period.previous)
  }

  function navigateDates(event: KeyboardEvent<HTMLDivElement>) {
    const available = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('button:enabled'))
    const current = available.indexOf(event.target as HTMLButtonElement)
    if (current === -1) return
    const index = event.key === 'ArrowRight' ? current + 1 : event.key === 'ArrowLeft' ? current - 1 :
      event.key === 'Home' ? 0 : event.key === 'End' ? available.length - 1 : undefined
    if (index === undefined) return
    event.preventDefault()
    available[index]?.focus()
  }

  return <>
    <div className={styles.paper} data-view={view}>
      <div className={styles.toolbar}>
        <h3>Choisissez une date</h3>
        <div className={styles.views} role="group" aria-label="Affichage du calendrier">
          <button type="button" aria-pressed={!monthly} onClick={() => changeView('week')}>Semaine</button>
          <button type="button" aria-pressed={monthly} onClick={() => changeView('month')}>Mois</button>
        </div>
      </div>
      <div className={styles.navigation}>
        <button type="button" aria-label={monthly ? 'Mois précédent' : 'Semaine précédente'}
          disabled={period.first <= today} onClick={() => move(period.previous)}>
          <ChevronLeft aria-hidden="true" />
        </button>
        <strong role="status">{period.title}</strong>
        <button type="button" aria-label={monthly ? 'Mois suivant' : 'Semaine suivante'} onClick={() => move(period.next)}>
          <ChevronRight aria-hidden="true" />
        </button>
      </div>
      <div role="group" aria-label="Dates de l’atelier" className={styles.days} key={view + period.first}
        onKeyDown={navigateDates} onPointerDown={startSwipe} onPointerUp={endSwipe}
        onPointerCancel={() => { gesture.current = undefined }}
        onClickCapture={event => {
          if (dragged.current && event.detail) event.stopPropagation()
        }}>
        {weekdays.map(name => <span className={styles.weekday} key={name} aria-hidden="true">
          {name[0]}<span>{name.slice(1)}</span>
        </span>)}
        {period.dates.map((date, index) => {
          const sessions = activity.byDate.get(date) ?? []
          const count = sessions.reduce((total, slot) => total + slot.remaining, 0)
          const active = choice?.date === date
          return <button key={date} type="button" data-date={date} className={styles.day}
            style={index === 0 ? { gridColumnStart: period.offset + 1 } : undefined}
            data-state={sessions.length ? availability(count) : 'empty'}
            aria-label={calendarDay(date) + ', ' + (sessions.length ? places(count) : 'aucune séance')}
            aria-pressed={active} aria-current={date === today ? 'date' : undefined}
            disabled={!count} onClick={() => chooseDay(date, sessions)}>
            <span className={styles.number}>
              <span className={styles.shortDay}>{weekdays[(index + period.offset) % 7]} </span>
              {Number(date.slice(-2))}
            </span>
            {sessions.length > 0 && <span className={styles.count}>
              <span className={styles.compact}>{count}</span>
              <span className={styles.long}>{count ? count + (count === 1 ? ' place' : ' places') : 'Complet'}</span>
            </span>}
            {active && <Flower />}
          </button>
        })}
      </div>
      <ul className={styles.legend} aria-label="Places par jour">
        <li data-state="free">Places libres</li>
        <li data-state="last">Dernière place</li>
        <li data-state="full">Complet</li>
      </ul>
      {(!visible.length || (!choice && !visible.some(hasSeats) && openDates.length > 0)) && <div className={styles.empty}>
        <p role="status">{visible.length ? 'Toutes les séances sont complètes' : 'Aucune séance'} {monthly ? 'ce mois-ci' : 'cette semaine'}.</p>
        <button type="button" onClick={() => move(nearby)}>Voir le {calendarDay(nearby)}</button>
      </div>}
    </div>
    {choice && slots && <div ref={times} className={styles.times}>
      <h3 role="status">{calendarDay(choice.date)}</h3>
      <div className={styles.slots} role="group" aria-label="Choisissez un horaire">
        {slots.map(slot => {
          const { start, end, price } = formatSession(slot)
          return <button key={slot.id} type="button" data-session={slot.id}
            aria-pressed={selected?.id === slot.id} disabled={!slot.remaining}
            onClick={() => setChoice({ date: choice.date, sessionId: slot.id })}>
            <strong><time dateTime={slot.starts_at}>{start}</time> – {end}</strong>
            <span>{price} par personne</span>
            <span className={styles.seats} data-state={availability(slot.remaining)}>{places(slot.remaining)}</span>
          </button>
        })}
      </div>
    </div>}
    {selected && <Fragment key={selected.id}>{renderBooking(selected)}</Fragment>}
  </>
}
