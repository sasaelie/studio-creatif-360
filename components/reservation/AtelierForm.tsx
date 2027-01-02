'use client'

import { useActionState, useState, type FormEvent } from 'react'
import { site } from '@/data/site'
import { paymentLabels, type Payment, type Workshop } from '@/lib/workshop-types'
import type { AdminWorkshop } from '@/lib/organiser'
import { readSchedule, type DateLimits } from '@/lib/series'
import ChampsFicheCours from './ChampsFicheCours'
import Horaires from './Horaires'
import admin from '@/app/admin/Admin.module.css'
import styles from '@/app/admin/seances/Seances.module.css'

function Publication({ multiple, pending }: { multiple: boolean; pending: boolean }) {
  return <div className={styles.publish}>
    <button type="submit" className={admin.primary} disabled={pending}>
      {pending ? 'Enregistrement…' : multiple ? 'Publier la série' : 'Publier la séance'}
    </button>
    <button type="submit" name="visibility" value="draft" className={admin.secondary} disabled={pending}>Garder en brouillon</button>
  </div>
}

export default function AtelierForm({ initial, dates, date, sessions, available, action }: {
  initial: Workshop['audience']
  dates: DateLimits
  date: string
  sessions: AdminWorkshop[]
  available: Payment[]
  action: (data: FormData) => Promise<void>
}) {
  const [audience, setAudience] = useState(initial)
  const [multiple, setMultiple] = useState(false)
  const [invalid, setInvalid] = useState('')
  const [weekly, setWeekly] = useState(false)
  // Un conflit renvoyé par le serveur ne doit pas réinitialiser les champs.
  const [title, setTitle] = useState<string>(site.beginnerTitle)
  const [capacity, setCapacity] = useState(String(site.groupCapacity))
  const [price, setPrice] = useState<string>()
  const [weeks, setWeeks] = useState('4')
  const [, publish, pending] = useActionState(async (_: void, data: FormData) => action(data), undefined)
  const [modes, setModes] = useState<Payment[]>(['sur_place'])
  const rate = audience === 'adultes' ? 'adult' : 'child'
  const suggestBeginnerPrice = price === undefined && title.trim() === site.beginnerTitle

  function checkSchedule(event: FormEvent<HTMLFormElement>) {
    const field = event.currentTarget.querySelector<HTMLElement>('[aria-invalid=true]')
    if (!field && readSchedule(new FormData(event.currentTarget), dates, available)) return
    event.preventDefault()
    if (field) {
      field.focus()
      return
    }
    if (title.trim().length < 3) setInvalid('Indiquez un intitulé d’au moins trois caractères.')
    else if (price && Number(price.replace(',', '.')) > 500) setInvalid('Le prix par place ne peut pas dépasser 500 €.')
    else setInvalid('Vérifiez les informations de l’atelier avant de continuer.')
  }

  return <section id="nouvelle" className={styles.create} aria-labelledby="titre-nouvelle">
    <h2 id="titre-nouvelle">Créer un atelier</h2>
    <form action={publish} className={admin.form} onSubmit={checkSchedule} onChange={() => setInvalid('')}>
      <div className={admin.field}>
        <label htmlFor="title">Intitulé du cours</label>
        <input id="title" name="title" required minLength={3} maxLength={100} value={title} onChange={event => setTitle(event.target.value)} />
      </div>
      <ChampsFicheCours />
      <fieldset>
        <legend>Pour quel groupe ?</legend>
        <div className={styles.choice}>
          {(['enfants','adultes'] as const).map(group => <button key={group} type="button" aria-pressed={group === audience}
            onClick={() => setAudience(group)}>{group === 'adultes' ? 'Adultes' : 'Enfants'}</button>)}
        </div>
        <input type="hidden" name="audience" value={audience} />
      </fieldset>
      <Horaires dates={dates} date={date} sessions={sessions} duration={site.workshopHours[rate]} multiple={multiple}
        weeks={weekly ? Number(weeks) : 1} onMode={mode => { setMultiple(mode); setInvalid('') }}>
        <label className={styles.tick}><input type="checkbox" checked={weekly} onChange={event => setWeekly(event.target.checked)} />Répéter chaque semaine</label>
        {weekly ? <div className={admin.field}>
          <label htmlFor="weeks">Nombre de semaines, première comprise</label>
          <input name="weeks" id="weeks" type="number" value={weeks} onChange={event => setWeeks(event.target.value)} min={2} max={52} required />
        </div> : <input name="weeks" type="hidden" value="1" />}
      </Horaires>
      <div className={admin.field}>
        <div className={styles.fields}>
          <div className={admin.field}>
            <label htmlFor="capacity">Places</label>
            <input id="capacity" name="capacity" type="number" inputMode="numeric" min={1} max={site.groupCapacity} value={capacity}
              onChange={event => setCapacity(event.target.value)} required />
          </div>
          <div className={admin.field}>
            <label htmlFor="price">Prix par place (€)</label>
            <input id="price" name="price" type="text" inputMode="decimal" maxLength={6} pattern="[0-9]{1,3}([,.][0-9]{1,2})?"
              aria-describedby={suggestBeginnerPrice ? 'tarif-debutant' : undefined}
              value={suggestBeginnerPrice ? site.workshopFee[rate] : price ?? ''} onChange={event => setPrice(event.target.value)} required />
          </div>
        </div>
        {suggestBeginnerPrice && <p id="tarif-debutant">Tarif débutant proposé. Vous pouvez le modifier.</p>}
      </div>
      <fieldset>
        <legend>Règlements acceptés</legend>
        {available.map(method => <label key={method} className={styles.tick}>
          <input name="payments" type="checkbox" value={method} checked={modes.includes(method)}
            onChange={event => setModes(event.target.checked ? [...modes, method] : modes.filter(mode => mode !== method))} />
          {paymentLabels[method]}
        </label>)}
        {!modes.length && <p role="alert">Choisissez au moins un règlement pour cet atelier.</p>}
        {available.length === 1 && <p>Les autres moyens de paiement apparaîtront après configuration des coordonnées du Studio.</p>}
      </fieldset>
      {invalid && <p role="alert">{invalid}</p>}
      {modes.length > 0 && <Publication pending={pending} multiple={weekly || multiple} />}
    </form>
  </section>
}
