'use client'

import { useActionState, useState, type FormEvent } from 'react'
import { site } from '@/data/site'
import { paymentLabels, type Payment, type Workshop } from '@/lib/workshop-types'
import { readSchedule, type DateLimits } from '@/lib/series'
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

export default function AtelierForm({ initial, dates, date, available, action }: {
  initial: Workshop['audience']
  dates: DateLimits
  date?: string
  available: Payment[]
  action: (data: FormData) => Promise<void>
}) {
  const [audience, setAudience] = useState(initial)
  const [multiple, setMultiple] = useState(false)
  const [invalid, setInvalid] = useState(false)
  const [weekly, setWeekly] = useState(false)
  // Un conflit renvoyé par le serveur ne doit pas réinitialiser les champs.
  const [title, setTitle] = useState('Atelier de couture')
  const [capacity, setCapacity] = useState(String(site.groupCapacity))
  const [price, setPrice] = useState<string>()
  const [weeks, setWeeks] = useState('4')
  const [, publish, pending] = useActionState(async (_: void, data: FormData) => action(data), undefined)
  const [modes, setModes] = useState<Payment[]>(['sur_place'])
  const rate = audience === 'adultes' ? 'adult' : 'child'

  function checkSchedule(event: FormEvent<HTMLFormElement>) {
    if (readSchedule(new FormData(event.currentTarget), dates, available)) return
    // Garder les champs saisis quand la dernière occurrence dépasse la limite.
    event.preventDefault()
    setInvalid(true)
    console.warn('[AtelierForm.tsx > checkSchedule] Planning refusé, mode reçu', multiple ? 'plusieurs jours' : 'un jour')
  }

  return <section id="nouvelle" className={styles.create} aria-labelledby="titre-nouvelle">
    <h2 id="titre-nouvelle">Créer un atelier</h2>
    <form action={publish} className={admin.form} onSubmit={checkSchedule} onChange={() => setInvalid(false)}>
      <div className={admin.field}>
        <label htmlFor="title">Intitulé du cours</label>
        <input id="title" name="title" required minLength={3} maxLength={100} value={title} onChange={event => setTitle(event.target.value)} />
      </div>
      <fieldset>
        <legend>Pour quel groupe ?</legend>
        <div className={styles.choice}>
          {(['enfants','adultes'] as const).map(group => <button key={group} type="button" aria-pressed={group === audience}
            onClick={() => { if (group !== audience) { setAudience(group); setPrice(undefined) } }}>{group === 'adultes' ? 'Adultes' : 'Enfants'}</button>)}
        </div>
        <input type="hidden" name="audience" value={audience} />
      </fieldset>
      <Horaires dates={dates} date={date} duration={site.workshopHours[rate]} multiple={multiple}
        onMode={mode => { setMultiple(mode); setInvalid(false) }} />
      <label className={styles.tick}><input type="checkbox" checked={weekly} onChange={event => setWeekly(event.target.checked)} />Répéter chaque semaine</label>
      {weekly ? <div className={admin.field}>
        <label htmlFor="weeks">Nombre de semaines, première comprise</label>
        <input name="weeks" id="weeks" type="number" value={weeks} onChange={event => setWeeks(event.target.value)} min={2} max={52} required />
      </div> : <input name="weeks" type="hidden" value="1" />}
      <div className={styles.fields}>
        <div className={admin.field}>
          <label htmlFor="capacity">Places</label>
          <input id="capacity" name="capacity" type="number" inputMode="numeric" min={1} max={site.groupCapacity} value={capacity}
            onChange={event => setCapacity(event.target.value)} required />
        </div>
        <div className={admin.field}>
          <label htmlFor="price">Prix par place (€)</label>
          <input id="price" name="price" type="text" inputMode="decimal" maxLength={6} pattern="[0-9]{1,3}([,.][0-9]{1,2})?"
            value={price ?? String(site.workshopFee[rate])} onChange={event => setPrice(event.target.value)} required />
        </div>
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
      {invalid && <p role="alert">Vérifiez les jours et les horaires. La dernière séance doit avoir lieu dans les 365 prochains jours.</p>}
      {modes.length > 0 && <Publication pending={pending} multiple={weekly || multiple} />}
    </form>
  </section>
}
