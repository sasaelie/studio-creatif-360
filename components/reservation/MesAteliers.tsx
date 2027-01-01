'use client'

import { useState } from 'react'
import { ChevronDown, Pencil, Search } from 'lucide-react'
import { confirmed } from '@/lib/demo-payment'
import { brusselsDate } from '@/lib/calendar-dates'
import { needsReview, submitted, type AdminWorkshop, type BookingActions, type DemoHistory, type Participant, type ManageSeries, type SeriesActions } from '@/lib/organiser'
import { formatSession, paymentLabels, type Payment, type Workshop } from '@/lib/workshop-types'
import { Inscrit } from './FicheSeance'
import ModifierAtelier, { type Edition } from './ModifierAtelier'
import SupprimerAtelier from './SupprimerAtelier'
import styles from './MesAteliers.module.css'
import fiche from './FicheSeance.module.css'

type Props = SeriesActions & {
  today: string
  available: Payment[]
  manageSeries: ManageSeries
  showDay: (date: string, id: string) => void
}

function normalize(text: string) {
  return text.toLocaleLowerCase('fr').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim()
}

function searchCourse(slot: Pick<Workshop, 'title' | 'audience' | 'starts_at' | 'minutes' | 'price_cents'>) {
  return normalize(slot.title + ' ' + slot.audience + ' ' + formatSession(slot).day)
}

const ordered = (a: AdminWorkshop, b: AdminWorkshop) => Date.parse(a.starts_at) - Date.parse(b.starts_at)
const upcoming = (slot: AdminWorkshop) => Date.parse(slot.starts_at) > Date.now()
const pendingCount = (slot: AdminWorkshop) => slot.bookings.filter(person => person.stage && person.stage !== 'confirmed').length

export function seriesIndex(sessions: AdminWorkshop[]) {
  // Deux créations du même intitulé restent deux ateliers indépendants.
  const groups = new Map<string, AdminWorkshop[]>()
  for (const slot of [...sessions].sort(ordered)) {
    const key = slot.series_id ?? slot.id
    const list = groups.get(key) ?? []
    list.push(slot)
    groups.set(key, list)
  }
  return Array.from(groups, ([id, slots]) => {
    const future = slots.filter(upcoming)
    const anchor = future[0] ?? slots[slots.length - 1]
    const bookings = future.reduce((sum, item) => sum + item.bookings.length, 0)
    const draft = future.some(slot => slot.draft)
    const status = !future.length ? 'Terminé' : future.every(slot => slot.draft) ? 'Brouillon' :
      future.every(slot => slot.closed) ? 'Fermé' : future.some(slot => slot.closed) ? 'Publication partielle' : 'Publié'
    const pending = future.reduce((sum, item) => sum + pendingCount(item), 0)
    return { id, slots, future, anchor, bookings, pending, draft, status }
  }).sort((a, b) => Number(!a.future.length) - Number(!b.future.length) || ordered(a.anchor, b.anchor))
}

type Group = ReturnType<typeof seriesIndex>[number]

function Atelier({ group, today, available, manageSeries, loadSeries, deleteSeries, showDay, setNotice }: Props & {
  group: Group
  setNotice: (message?: string) => void
}) {
  const { anchor, future, slots, bookings } = group
  const [edit, setEdit] = useState<Edition>()
  const [allDates, setAllDates] = useState(false)
  const drafted = future.every(slot => slot.draft)
  const orderedSlots = [...future, ...slots.slice(0, slots.length - future.length)]
  function begin(action: Edition['action'], session = anchor) {
    setNotice(undefined)
    setEdit({ action, session })
  }
  function editor(edition: Edition) {
    return <ModifierAtelier {...edition} today={today} available={available} loadSeries={loadSeries} manageSeries={manageSeries}
      done={message => { setEdit(undefined); setNotice(message) }} />
  }
  return <div className={styles.detail}>
    {future.length > 0 && !edit && <>
      <div className={styles.actions}>
        {bookings === 0 && <button className={styles.primary} type="button" onClick={() => begin('edit')}>
          <Pencil size={16} aria-hidden="true" />Modifier l’atelier
        </button>}
        {!drafted && <button className={styles.secondary} type="button" onClick={() => begin('draft')}>Mettre en brouillon</button>}
        {future.some(slot => slot.closed) && <button className={styles.primary} type="button" onClick={() => begin('publish')}>Publier l’atelier</button>}
      </div>
      {bookings > 0 && <p>Les inscriptions protègent le tarif et les horaires réservés. Vous pouvez encore déplacer les séances sans inscrit.</p>}
    </>}
    {edit && edit.action !== 'adjust' && editor(edit)}
    <ul className={styles.dates}>
      {(allDates ? orderedSlots : orderedSlots.slice(0, 5)).map(slot => {
        const { day, start, end, price } = formatSession(slot)
        const state = !upcoming(slot) ? 'Passée' : slot.draft ? 'Brouillon' : slot.closed ? 'Fermée' :
          slot.bookings.length === slot.capacity ? 'Complète' : 'Ouverte'
        return <li key={slot.id}>
          <div className={styles.date}>
            <strong>{day} · <span className={styles.range}>{start} – {end}</span></strong>
            <span>{state} · {slot.bookings.length}/{slot.capacity} {slot.capacity === 1 ? 'place' : 'places'}
              {pendingCount(slot) > 0 && ' dont ' + pendingCount(slot) + ' en attente'} · {price}</span>
          </div>
          {!edit && <div className={styles.links}>
            <button type="button" onClick={() => showDay(brusselsDate(slot.starts_at), slot.id)}>
              {slot.bookings.length ? 'Voir les inscrits' : 'Voir au calendrier'}
            </button>
            {upcoming(slot) && !slot.bookings.length &&
              <button type="button" onClick={() => begin('adjust', slot)}>Modifier l’horaire</button>}
          </div>}
          {edit?.action === 'adjust' && edit.session.id === slot.id && editor(edit)}
        </li>
      })}
    </ul>
    {!edit && slots.length > 5 && <button className={styles.secondary} type="button" aria-expanded={allDates}
      onClick={() => setAllDates(!allDates)}>{allDates ? 'Réduire la liste' : 'Voir les ' + slots.length + ' dates'}</button>}
    {!edit && <SupprimerAtelier session={anchor} loadSeries={loadSeries} deleteSeries={deleteSeries} />}
  </div>
}

function Recherche({ label, query, change }: { label: string; query: string; change: (value: string) => void }) {
  return <label className={styles.search}>
    <Search size={18} aria-hidden="true" />
    <input type="search" aria-label={label} placeholder={label} value={query} onChange={event => change(event.target.value)} />
  </label>
}

export default function MesAteliers({ groups, ...actions }: Props & { groups: Group[] }) {
  const [expanded, setExpanded] = useState<string>()
  const [notice, setNotice] = useState<string>()
  const [filter, setFilter] = useState('Tous')
  const [query, setQuery] = useState('')
  const search = normalize(query)
  const matches = groups.filter(group => (filter === 'Tous' || (filter === 'Brouillons' ? group.draft : group.bookings > 0)) &&
    (!search || group.slots.some(slot => searchCourse(slot).includes(search))))
  return <section className={styles.panel} aria-label="Mes ateliers">
    <h2>Mes ateliers</h2>
    <Recherche label="Atelier, groupe ou date" query={query} change={setQuery} />
    <div className={styles.filters} role="group" aria-label="Filtrer les ateliers">
      {['Tous', 'Avec inscriptions', 'Brouillons'].map(label =>
        <button type="button" key={label} aria-pressed={filter === label} onClick={() => setFilter(label)}>{label}</button>)}
    </div>
    {notice && !matches.some(group => group.id === expanded) && <p className={styles.success} role="status">{notice}</p>}
    {!matches.length && <p role="status">{groups.length ? 'Aucun atelier pour cette recherche.' : 'Créez un premier atelier pour le retrouver ici.'}</p>}
    {matches.map(group => {
      const { id, anchor, status, future, bookings, pending } = group
      const ready = bookings - pending
      const { day, start, end } = formatSession(anchor)
      const active = expanded === id
      return <article key={id} data-series={id} className={styles.card}>
        <button type="button" className={styles.toggle} data-series-toggle="" aria-expanded={active}
          onClick={() => { setNotice(undefined); setExpanded(active ? undefined : id) }}>
          <span className={styles.line}>
            <span>{anchor.audience}</span>
            <span data-live={status === 'Publié'}>{status}</span>
          </span>
          <strong>{anchor.title}</strong>
          <span>{day} · <span className={styles.range}>{start} – {end}</span></span>
          {!!future.length && <span className={styles.totals}>
            {future.length} séance{future.length > 1 ? 's' : ''} à venir · {ready} réservation{ready > 1 ? 's' : ''}
            {pending > 0 && ' · ' + pending + ' en attente'}
          </span>}
          <ChevronDown size={20} aria-hidden="true" />
        </button>
        {active && notice && <p className={styles.success} role="status">{notice}</p>}
        {active && <Atelier group={group} setNotice={setNotice} {...actions} />}
      </article>
    })}
  </section>
}

const historyLabels = {
  cancelled: 'Réservation annulée',
  refused: 'Demande refusée',
  expired: 'Délai expiré',
  abandoned: 'Paiement abandonné',
  'paypal-refused': 'Paiement PayPal refusé',
} as const

function Historique({ entry }: { entry: DemoHistory }) {
  const { person, slot, status, reason, refund } = entry
  const { day, start, end, price } = formatSession(slot)
  return <article className={fiche.session} data-history-item={person.id}>
    <time dateTime={slot.starts_at}>{day} · <span className={styles.range}>{start} – {end}</span></time>
    <h4>{slot.title} · {slot.audience}</h4>
    <strong>{person.first_name} {person.last_name}</strong>
    <p className={fiche.status} data-stage={status}>{historyLabels[status]}</p>
    <p>{person.reference} · {paymentLabels[person.payment ?? 'sur_place']} · {price}</p>
    {reason && <p>{reason}</p>}
    {refund && <p className={styles.refund} data-refund="">Remboursement à examiner · {price}</p>}
  </article>
}

type Filter = 'Toutes' | 'Règlements à vérifier' | 'En attente' | 'Confirmées' | 'Virements à vérifier' | 'Historique' | 'Remboursements'
const demoFilters: Filter[] = ['Toutes', 'En attente', 'Confirmées', 'Virements à vérifier', 'Historique']
const filters: Filter[] = ['Toutes', 'Règlements à vérifier']

function matchesStatus(person: Participant, price: number, filter: Filter) {
  const review = needsReview(person, price)
  switch (filter) {
    case 'Toutes': return true
    case 'Règlements à vérifier': return review
    case 'Virements à vérifier': return person.payment === 'virement' && review
    case 'Confirmées': return confirmed(person, price)
    case 'En attente': return !confirmed(person, price)
    default: return false
  }
}

function matchesPerson(person: Participant, search: string) {
  return normalize([person.first_name, person.last_name, person.email, person.guardian, person.reference].join(' ')).includes(search)
}

export function ReservationsOrganisateur({ sessions, history = [], ...actions }: BookingActions & { sessions: AdminWorkshop[] }) {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<Filter>('Toutes')
  const [limit, setLimit] = useState(8)
  const search = normalize(query)
  const past = filter === 'Historique' || filter === 'Remboursements'
  const matches = past ? [] : sessions.filter(slot => slot.bookings.length).sort((a, b) =>
    Number(upcoming(b)) - Number(upcoming(a)) || ordered(a, b)).flatMap(session => {
    const course = !search || searchCourse(session).includes(search)
    const people = session.bookings.filter(person => submitted(person) && matchesStatus(person, session.price_cents, filter) &&
      (course || matchesPerson(person, search)))
    return people.length ? [{ session, people }] : []
  })
  const archive = history.filter(entry => submitted(entry.person) &&
    (!search || searchCourse(entry.slot).includes(search) || matchesPerson(entry.person, search)))
  const refunds = archive.filter(entry => entry.refund)
  const entries = filter === 'Remboursements' ? refunds : archive
  const count = past ? entries.length : matches.length

  function select(next: Filter) {
    setLimit(8)
    setFilter(next)
  }

  return <section className={styles.panel} aria-label="Réservations">
    <h2>Réservations</h2>
    <Recherche label="Nom, atelier ou référence" query={query} change={value => { setQuery(value); setLimit(8) }} />
    <div role="group" aria-label="Filtrer les réservations" className={styles.filters}>
      {(actions.demoAct ? demoFilters : filters).map(label =>
        <button key={label} type="button" aria-pressed={filter === label} onClick={() => select(label)}>{label}</button>)}
      {(refunds.length > 0 || filter === 'Remboursements') && <button className={styles.refunds} type="button"
        aria-pressed={filter === 'Remboursements'} onClick={() => select('Remboursements')}>
        Remboursements à examiner ({refunds.length})
      </button>}
    </div>
    {!count && <p role="status">{past ? 'Aucune demande dans cet historique.' :
      filter === 'Règlements à vérifier' ? 'Aucun règlement à vérifier.' :
        filter === 'Virements à vérifier' ? 'Aucun virement à vérifier.' : 'Aucune réservation trouvée.'}</p>}
    {past && entries.slice(0, limit).map(entry => <Historique key={entry.person.id} entry={entry} />)}
    {matches.slice(0, limit).map(({ session, people }) => {
      const { day, start, end } = formatSession(session)
      return <article className={fiche.session} key={session.id}>
        <time dateTime={session.starts_at}>{day} · <span className={styles.range}>{start} – {end}</span></time>
        <h4>{session.title} · {session.audience}</h4>
        <ul>{people.map(person =>
          <Inscrit key={person.id} person={person} session={session} upcoming={upcoming(session)} {...actions} />)}</ul>
      </article>
    })}
    {count > limit && <button type="button" className={styles.secondary} onClick={() => setLimit(limit + 8)}>Voir la suite</button>}
  </section>
}
