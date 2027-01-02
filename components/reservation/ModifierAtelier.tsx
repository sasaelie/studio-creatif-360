'use client'

import { useEffect, useRef, useState, useTransition, type FormEvent } from 'react'
import { unstable_rethrow } from 'next/navigation'
import { site } from '@/data/site'
import { brusselsDate } from '@/lib/calendar-dates'
import type { AdminWorkshop, ManageSeries, SeriesActions } from '@/lib/organiser'
import { readChange, seriesDates, timeError, type SeriesChange } from '@/lib/series'
import { formatSession, paymentLabels, type Payment } from '@/lib/workshop-types'
import ChampsFicheCours from './ChampsFicheCours'
import styles from './MesAteliers.module.css'

export type Edition = {
  action: SeriesChange['action']
  session: AdminWorkshop
}

type Props = Edition & Pick<SeriesActions, 'loadSeries'> & {
  today: string
  available: Payment[]
  manageSeries: ManageSeries
  done: (message?: string) => void
}

const errors = {
  booked: 'Une inscription protège cette séance. Vous pouvez encore suspendre les nouvelles réservations.',
  conflict: 'Un autre atelier occupe cet horaire. Vérifiez les dates avant de continuer.',
  changed: 'Le planning a changé. Fermez ce formulaire et vérifiez les inscriptions avant de recommencer.',
  invalid: 'Vérifiez la date, les horaires et les informations de l’atelier.',
  error: 'Le Studio n’a pas pu enregistrer cette modification. Actualisez le planning avant de réessayer.',
}
const labels = {
  edit: ['Enregistrer les modifications', 'Atelier modifié.'],
  adjust: ['Enregistrer l’horaire', 'Horaire modifié.'],
  draft: ['Confirmer la mise en brouillon', 'Atelier en brouillon. Les inscriptions sont conservées.'],
  publish: ['Confirmer la publication', 'Les prochaines séances sont publiées.'],
}

export default function ModifierAtelier({ session, action, today, available, loadSeries, manageSeries, done }: Props) {
  const [version, setVersion] = useState('')
  const [message, setMessage] = useState('')
  const [pending, start] = useTransition()
  const form = useRef<HTMLFormElement>(null)
  const limits = seriesDates(today)
  const times = formatSession(session)
  useEffect(() => {
    let active = true
    form.current?.focus({ preventScroll: true })
    form.current?.scrollIntoView({ block: 'nearest' })
    // La même version doit être présentée à la lecture et à la validation.
    void loadSeries(session.id).then(result => {
      if (!active) return
      if (result) setVersion(result.version)
      else setMessage(errors.error)
    }).catch(error => {
      unstable_rethrow(error)
      console.error('[ModifierAtelier.tsx > loadSeries] Lecture impossible, type reçu', typeof error)
      if (active) setMessage(errors.error)
    })
    return () => { active = false }
  }, [session.id, action])

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending || !version) return
    const data = new FormData(event.currentTarget)
    data.set('action', action)
    if (!readChange(data, limits, available)) {
      if (action === 'adjust') setMessage(timeError(String(data.get('time')), String(data.get('end'))) || errors.invalid)
      else setMessage('Vérifiez le titre, le tarif (500 € maximum) et choisissez au moins un règlement.')
      return
    }
    start(async () => {
      try {
        const result = await manageSeries(session.id, version, data)
        if (result === 'updated') done(labels[action][1])
        else {
          if (result === 'changed') setVersion('')
          setMessage(errors[result])
        }
      } catch (error) {
        unstable_rethrow(error)
        console.error('[ModifierAtelier.tsx > submit] Modification impossible, type reçu', typeof error)
        setMessage(errors.error)
      }
    })
  }

  return <form ref={form} tabIndex={-1} aria-label={labels[action][0]} className={styles.form}
    onSubmit={submit} aria-busy={pending} data-edit-series={action === 'edit' ? '' : undefined}
    data-edit-slot={action === 'adjust' ? '' : undefined}>
    {action === 'edit' && <>
      <p>Ces changements s’appliqueront à toutes les dates à venir.</p>
      <label>Intitulé du cours<input required name="title" defaultValue={session.title} minLength={3} maxLength={100} /></label>
      <ChampsFicheCours description={session.description} materials={session.materials} />
      <label>Groupe<select name="audience" defaultValue={session.audience}>
        <option value="adultes">Adultes</option><option value="enfants">Enfants</option>
      </select></label>
      <div className={styles.fields}>
        <label>Places<input name="capacity" type="number" inputMode="numeric" min={1} max={site.groupCapacity}
          required defaultValue={session.capacity} /></label>
        <label>Prix par place (€)<input name="price" inputMode="decimal" pattern="[0-9]{1,3}([,.][0-9]{1,2})?"
          required defaultValue={session.price_cents / 100} /></label>
      </div>
      <fieldset><legend>Règlements acceptés</legend>
        {available.map(method => <label key={method}>
          <input name="payments" type="checkbox" value={method} defaultChecked={session.payments?.includes(method) ?? method === 'sur_place'} />
          {paymentLabels[method]}
        </label>)}
      </fieldset>
    </>}
    {action === 'adjust' && <>
      <p>Seule la séance du {times.day} à {times.start} changera.</p>
      <label>Date<input type="date" name="date" required min={limits.minimum} max={limits.maximum}
        defaultValue={brusselsDate(session.starts_at)} /></label>
      <div className={styles.fields}>
        <label>Début<input type="time" name="time" min="08:00" max="21:00" defaultValue={times.start} required /></label>
        <label>Fin<input type="time" name="end" defaultValue={times.end} required /></label>
      </div>
    </>}
    {action === 'draft' && <p>Les prochaines dates disparaîtront du calendrier public. Les places déjà réservées et leurs QR codes resteront valables.</p>}
    {action === 'publish' && <p>Toutes les dates à venir seront de nouveau visibles, y compris les séances fermées séparément.</p>}
    {message && <p role="alert">{message}</p>}
    <div className={styles.actions}>
      <button className={styles.primary} type="submit" disabled={!version || pending}>
        {pending ? 'Enregistrement…' : labels[action][0]}
      </button>
      <button className={styles.secondary} type="button" disabled={pending} onClick={() => done()}>Annuler</button>
    </div>
  </form>
}
