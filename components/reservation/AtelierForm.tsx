'use client'

import { useActionState, useState } from 'react'
import { site } from '@/data/site'
import { paymentLabels, type Payment, type Workshop } from '@/lib/workshop-types'
import type { DateLimits } from '@/lib/series'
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

export default function AtelierForm({ initial, dates, available, action }: {
  initial: Workshop['audience']
  dates: DateLimits
  available: Payment[]
  action: (data: FormData) => Promise<void>
}) {
  const [audience, setAudience] = useState(initial)
  const [weekly, setWeekly] = useState(false)
  const [, publish, pending] = useActionState(async (_: void, data: FormData) => action(data), undefined)
  const [modes, setModes] = useState<Payment[]>(['sur_place'])
  const rate = audience === 'adultes' ? 'adult' : 'child'
  return <section id="nouvelle" className={styles.create} aria-labelledby="titre-nouvelle">
    <h2 id="titre-nouvelle">Créer un atelier</h2>
    <form action={publish} className={admin.form}>
      <div className={admin.field}>
        <label htmlFor="title">Intitulé du cours</label>
        <input id="title" name="title" required minLength={3} maxLength={100} defaultValue="Atelier de couture" />
      </div>
      <fieldset>
        <legend>Pour quel groupe ?</legend>
        <div className={styles.choice}>
          {(['enfants','adultes'] as const).map(group => <button key={group} type="button" aria-pressed={group === audience}
            onClick={() => setAudience(group)}>{group === 'adultes' ? 'Adultes' : 'Enfants'}</button>)}
        </div>
        <input type="hidden" name="audience" value={audience} />
      </fieldset>
      <div className={styles.fields}>
        <div className={admin.field}>
          <label htmlFor="date">Première date</label>
          <input id="date" name="date" type="date" required min={dates.minimum} max={dates.maximum} />
        </div>
        <div className={admin.field}>
          <label htmlFor="time">Début à Bruxelles</label>
          <input id="time" name="time" type="time" min="08:00" max="21:00" required />
        </div>
      </div>
      <div className={styles.fields}>
        <div className={admin.field}>
          <label htmlFor="minutes">Durée (min)</label>
          <input id="minutes" key={rate} name="minutes" type="number" inputMode="numeric" min={30} max={240} defaultValue={site.workshopHours[rate] * 60} required />
        </div>
        <div className={admin.field}>
          <label htmlFor="capacity">Places</label>
          <input id="capacity" name="capacity" type="number" inputMode="numeric" min={1} max={site.groupCapacity} defaultValue={site.groupCapacity} required />
        </div>
        <div className={admin.field}>
          <label htmlFor="price">Prix par place (€)</label>
          <input id="price" key={rate} name="price" type="text" inputMode="decimal" maxLength={6} pattern="[0-9]{1,3}([,.][0-9]{1,2})?" defaultValue={site.workshopFee[rate]} required />
        </div>
      </div>
      <label className={styles.tick}><input type="checkbox" checked={weekly} onChange={event => setWeekly(event.target.checked)} />Répéter chaque semaine</label>
      {weekly ? <div className={admin.field}>
        <label htmlFor="weeks">Nombre de séances, première date comprise</label>
        <input name="weeks" id="weeks" type="number" defaultValue={4} min={2} max={52} required />
      </div> : <input name="weeks" type="hidden" value="1" />}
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
      {modes.length > 0 && <Publication pending={pending} multiple={weekly} />}
    </form>
  </section>
}
