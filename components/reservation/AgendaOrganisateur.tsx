'use client'

import { Fragment, useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { CalendarDays, ChevronLeft, ChevronRight, Layers, Plus, Users } from 'lucide-react'
import { brusselsDate, calendarDay, calendarPeriod, type CalendarView } from '@/lib/calendar-dates'
import { addDays, seriesDates } from '@/lib/series'
import dates from './CalendrierAteliers.module.css'
import styles from './AgendaOrganisateur.module.css'

type Item = {
  id: string
  starts_at: string
  count: number
  capacity: number
  closed: boolean
  pending: number
  detail: ReactNode
}

type Section = 'catalog' | 'calendar' | 'bookings' | 'create'

type Props = {
  workshopCount: number
  renderPanel: (panel: 'catalog' | 'bookings', showDay: (date: string, id: string) => void) => ReactNode
  today: string
  selectedDate?: string
  revision?: string
  items: Item[]
  create: (date: string) => ReactNode
  notice?: ReactNode
  error?: boolean
}

const weekdays = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim']

function indexDays(items: Item[]) {
  const days = new Map<string, Item[]>()
  const ordered = [...items].sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at))
  const pending: string[] = []
  let total = 0
  for (const item of ordered) {
    const date = brusselsDate(item.starts_at)
    const group = days.get(date) ?? []
    group.push(item)
    days.set(date, group)
    if (item.pending && date !== pending[pending.length - 1]) pending.push(date)
    total += item.pending
  }
  return { days, pending, total }
}

function state(slots: Item[]) {
  if (!slots.length) return 'empty'
  const open = slots.filter(slot => !slot.closed)
  if (!open.length) return 'closed'
  return open.every(slot => slot.count >= slot.capacity) ? 'full' : 'free'
}

function plural(count: number, word: string) {
  return count + ' ' + word + (count > 1 ? 's' : '')
}

function moveFocus(event: KeyboardEvent<HTMLDivElement>) {
  const offset = { ArrowRight: 1, ArrowLeft: -1, ArrowUp: -7, ArrowDown: 7 }[event.key]
  if (!offset) return
  const buttons = Array.from(event.currentTarget.querySelectorAll('button'))
  const index = buttons.indexOf(event.target as HTMLButtonElement)
  if (index < 0) return
  event.preventDefault()
  buttons[index + offset]?.focus()
}

export default function AgendaOrganisateur({ today, items, selectedDate, revision, create, error, notice, workshopCount, renderPanel }: Props) {
  const { days, pending, total } = useMemo(() => indexDays(items), [items])
  const [day, select] = useState(() => selectedDate ?? Array.from(days.keys()).find(date => date >= today) ?? today)
  const [view, setView] = useState<CalendarView>('week')
  const [panel, setPanel] = useState<Section>('calendar')
  const [removed, setRemoved] = useState(false)
  const creating = panel === 'create'
  const controls = [
    { id: 'catalog', label: 'Mes ateliers', icon: Layers, count: workshopCount },
    { id: 'calendar', label: 'Calendrier', icon: CalendarDays, count: items.length },
    { id: 'bookings', label: 'Réservations', icon: Users, count: items.reduce((sum, item) => sum + item.count, 0) },
    { id: 'create', label: 'Créer un atelier', icon: Plus },
  ] as const
  const lastChange = useRef({ revision, selectedDate, count: items.length })
  const grid = useRef<HTMLDivElement>(null)
  const details = useRef<HTMLDivElement>(null)
  const current = days.get(day) ?? []
  const period = calendarPeriod(day, view)
  const monthly = view === 'month'
  const { maximum } = seriesDates(today)
  const outOfRange = day < today || day > maximum

  useEffect(() => {
    // Un refus garde les horaires saisis. Une publication ramène à sa première date.
    if (error || (lastChange.current.revision === revision && lastChange.current.selectedDate === selectedDate)) return
    const didRemove = items.length < lastChange.current.count
    setRemoved(didRemove)
    lastChange.current = { revision, selectedDate, count: items.length }
    if (selectedDate) select(selectedDate)
    // Revenir au calendrier après une création ou suppression, garder l’inscrit à l’écran après un paiement.
    if (!creating && (!didRemove || panel !== 'calendar')) return
    setPanel('calendar')
    const frame = requestAnimationFrame(() => {
      const active = grid.current?.querySelector<HTMLButtonElement>('[aria-pressed="true"]')
      active?.focus({ preventScroll: true })
      active?.scrollIntoView({ block: 'center' })
    })
    return () => cancelAnimationFrame(frame)
  }, [selectedDate, revision, error, items.length])

  function showDay(date: string, focus = false, id?: string) {
    select(date)
    requestAnimationFrame(() => {
      const target = details.current
      if (!target) return
      if (id) {
        const session = target.querySelector<HTMLElement>('[data-workshop="' + CSS.escape(id) + '"]')
        const roster = session?.querySelector<HTMLDetailsElement>('details')
        if (roster) {
          roster.open = true
          roster.querySelector('summary')?.focus({ preventScroll: true })
          roster.scrollIntoView({ block: 'center' })
        } else {
          session?.scrollIntoView({ block: 'center' })
        }
        return
      }
      if (focus) {
        const person = target.querySelector<HTMLElement>('[data-review="true"]')?.closest<HTMLElement>('[data-registration]')
        const roster = person?.closest('details')
        if (roster && person) {
          roster.open = true
          person.querySelector('summary')?.focus({ preventScroll: true })
          person.scrollIntoView({ block: 'center' })
          return
        }
        target.focus({ preventScroll: true })
      }
      if (focus || target.getBoundingClientRect().top > window.innerHeight - 130) {
        target.scrollIntoView({ block: 'start' })
      }
    })
  }

  function changePeriod(first: string) {
    const next = calendarPeriod(first, view)
    const available = next.dates.filter(date => date >= today && date <= maximum)
    select(available.find(date => days.has(date)) ?? available[0] ?? next.dates.find(date => days.has(date)) ?? first)
  }

  return <section data-agenda="" className={styles.agenda} aria-label="Planning des ateliers">
    <div className={styles.tools} role="group" aria-label="Gérer les ateliers">
      {controls.map(control => {
        const { id, label, icon: Icon } = control
        const unavailable = id === 'create' && outOfRange && panel === 'calendar'
        return <button key={id} type="button" aria-pressed={panel === id} aria-label={label}
          disabled={unavailable} aria-describedby={unavailable ? 'date-indisponible' : undefined}
          onClick={() => {
            if (id === 'create' && outOfRange) select(today)
            setPanel(id)
          }}>
          <Icon aria-hidden="true" size={21} strokeWidth={1.7} />
          <span>{label}</span>
          {'count' in control && <small aria-hidden="true">{control.count}</small>}
        </button>
      })}
    </div>
    {panel === 'calendar' && total > 0 && <button type="button" className={styles.pending}
      onClick={() => showDay(pending.find(date => date >= day) ?? pending[0], true)}>
      {plural(total, 'règlement')} à vérifier
    </button>}
    {panel === 'calendar' && outOfRange && <p role="status" id="date-indisponible">
      {day < today ? 'Cette date est passée.' : 'Cette date est trop éloignée.'} Choisissez une date entre aujourd’hui et le {calendarDay(maximum)}.
    </p>}
    {panel === 'catalog' || panel === 'bookings' ? <>
      {(panel === 'bookings' || removed || error) && notice}
      {renderPanel(panel, (date, id) => { setPanel('calendar'); showDay(date, false, id) })}
    </> : creating ? <>
      {create(day)}
      {error && notice}
    </> : <>
      {notice}
      <div className={dates.calendar}>
        <div className={dates.paper} data-view={view}>
          <div className={dates.toolbar + ' ' + styles.toolbar}>
            <button type="button" className={styles.today} onClick={() => select(today)}>Aujourd’hui</button>
            <div className={dates.views} role="group" aria-label="Affichage du planning">
              <button type="button" aria-pressed={!monthly} onClick={() => setView('week')}>Semaine</button>
              <button type="button" aria-pressed={monthly} onClick={() => setView('month')}>Mois</button>
            </div>
          </div>
          <div className={dates.navigation}>
            <button type="button" aria-label={monthly ? 'Mois précédent' : 'Semaine précédente'}
              disabled={period.first <= addDays(today, -30)}
              onClick={() => changePeriod(period.previous)}><ChevronLeft aria-hidden="true" /></button>
            <strong role="status">{period.title}</strong>
            <button type="button" aria-label={monthly ? 'Mois suivant' : 'Semaine suivante'}
              disabled={period.next > maximum}
              onClick={() => changePeriod(period.next)}><ChevronRight aria-hidden="true" /></button>
          </div>
          <div className={dates.days} ref={grid} role="group" aria-label="Jours du planning" onKeyDown={moveFocus}>
            {weekdays.map(name => <span className={dates.weekday} key={name} aria-hidden="true">
              {name[0]}<span>{name.slice(1)}</span>
            </span>)}
            {period.dates.map((date, index) => {
              const slots = days.get(date) ?? []
              const status = state(slots)
              const waiting = slots.reduce((sum, item) => sum + item.pending, 0)
              const label = slots.length ? plural(slots.length, 'séance') : 'aucune séance'
              const availability = status === 'closed' ? ', inscriptions fermées' : status === 'full' ? ', complet' : ''
              return <button type="button" key={date} data-day={date} data-state={status} className={dates.day}
                style={index === 0 ? { gridColumnStart: period.offset + 1 } : undefined}
                aria-label={calendarDay(date) + ', ' + label + availability + (waiting ? ', ' + plural(waiting, 'règlement') + ' à vérifier' : '')}
                aria-pressed={day === date} aria-current={date === today ? 'date' : undefined} onClick={() => showDay(date)}>
                <span className={dates.number}>
                  <span className={dates.shortDay}>{weekdays[(index + period.offset) % 7]} </span>
                  {Number(date.slice(-2))}
                </span>
                {slots.length > 0 && <span className={dates.count}>
                  <span className={dates.compact}>{slots.length}</span>
                  <span className={dates.long}>{label}</span>
                </span>}
                {waiting > 0 && <span className={styles.dot} aria-hidden="true" />}
              </button>
            })}
          </div>
          <ul className={dates.legend} aria-label="Nombre de séances par jour">
            <li data-state="free">Séances</li>
            <li data-state="full">Complet</li>
            <li data-state="closed">Fermé</li>
          </ul>
        </div>
      </div>
      <div className={styles.details} data-agenda-details="" ref={details} tabIndex={-1}>
        <h3 aria-live="polite">{calendarDay(day)}</h3>
        {current.map(item => <Fragment key={item.id}>{item.detail}</Fragment>)}
        {!current.length && <p>{items.length ? 'Aucune séance ce jour-là.' : 'Aucune séance pour le moment.'}</p>}
      </div>
    </>}
  </section>
}
