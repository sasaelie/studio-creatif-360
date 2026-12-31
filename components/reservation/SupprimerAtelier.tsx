'use client'

import { useEffect, useId, useRef, useState, useTransition } from 'react'
import { unstable_rethrow } from 'next/navigation'
import { ChevronDown, Trash2 } from 'lucide-react'
import { brusselsDate } from '@/lib/calendar-dates'
import type { AdminWorkshop, SeriesActions, SeriesSummary } from '@/lib/organiser'
import styles from './SupprimerAtelier.module.css'

type Props = SeriesActions & { session: AdminWorkshop }

const date = new Intl.DateTimeFormat('fr-BE', { timeZone: 'Europe/Brussels', dateStyle: 'medium' })
const hour = new Intl.DateTimeFormat('fr-BE', { timeZone: 'Europe/Brussels', hour: '2-digit', minute: '2-digit' })

function Dates({ dates }: Pick<SeriesSummary, 'dates'>) {
  const first = new Date(dates[0].starts_at)
  const last = new Date(dates[dates.length - 1].starts_at)
  const rows = dates.map(slot => {
    const start = Date.parse(slot.starts_at)
    return <li key={slot.starts_at}>
      <time dateTime={slot.starts_at}>{date.format(start)}</time>
      <span>{hour.format(start)} – {hour.format(start + slot.minutes * 60000)}</span>
    </li>
  })
  return dates.length === 1 ? <ul className={styles.dates}>{rows}</ul> : <details className={styles.list}>
    <summary>
      <span>{dates.length} séances · {date.formatRange(first, last)}</span>
      <ChevronDown size={18} aria-hidden="true" />
    </summary>
    <ul className={styles.dates}>{rows}</ul>
  </details>
}

function Confirmation({ session, loadSeries, deleteSeries, dismiss }: Props & { dismiss: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const heading = useId()
  const [summary, setSummary] = useState<SeriesSummary | null>(null)
  const [error, setError] = useState('')
  const [checked, setChecked] = useState(false)
  const [pending, start] = useTransition()
  const bookings = summary?.dates.reduce((total, d) => total + d.bookings, 0) ?? 0
  const paid = summary?.dates.reduce((total, d) => total + d.paid, 0) ?? 0

  function failure(reason: unknown) {
    unstable_rethrow(reason)
    console.warn('[SupprimerAtelier.tsx > Confirmation] Opération non confirmée, type reçu',
      reason instanceof Error ? reason.name : typeof reason)
    setError('Impossible de vérifier cet atelier. Actualisez le calendrier avant de réessayer.')
  }

  async function refresh() {
    setError('')
    setChecked(false)
    setSummary(null)
    try {
      const result = await loadSeries(session.id)
      if (result) setSummary(result)
      else failure(result)
    } catch (reason) { failure(reason) }
  }

  useEffect(() => {
    dialog.current?.showModal()
    void refresh()
  }, [])

  function confirm() {
    if (!summary || error || pending || (bookings > 0 && !checked)) return
    start(async () => {
      try {
        const result = await deleteSeries(session.id, summary.version, brusselsDate(session.starts_at), true)
        if (result === 'changed') setError('Le planning ou les inscriptions ont changé. Vérifiez le nouveau récapitulatif.')
        else if (result !== 'deleted') failure(result)
      } catch (reason) { failure(reason) }
    })
  }

  return <dialog ref={dialog} aria-labelledby={heading} data-deletion="" className={styles.panel}
    onCancel={event => { if (pending) event.preventDefault() }} onClose={dismiss}>
    <h2 id={heading}>Supprimer l’atelier ?</h2>
    <p className={styles.title}>{session.title} · {session.audience}</p>
    {error ? <p role="alert">{error}</p> : !summary ? <p role="status">Vérification des dates…</p> : <>
      <Dates dates={summary.dates} />
      {bookings ? <>
        <p><strong>{bookings} inscription{bookings > 1 ? 's' : ''}</strong> · {paid
          ? paid + (paid === 1 ? ' paiement reçu' : ' paiements reçus') : 'Aucun paiement enregistré'}</p>
        <p>Les inscriptions et leurs QR codes seront annulés. Aucun message ni remboursement ne sera envoyé automatiquement.</p>
        <label><input type="checkbox" checked={checked} disabled={pending} onChange={event => setChecked(event.target.checked)} />
          Je confirme la suppression définitive de toutes ces dates et des inscriptions associées.
        </label>
      </> : <p>Aucune inscription. {summary.dates.length > 1
        ? 'Toutes ces dates seront supprimées définitivement.' : 'Cette séance sera supprimée définitivement.'}</p>}
    </>}
    <div className={styles.actions}>
      <button type="button" disabled={pending} onClick={() => dialog.current?.close()}>Annuler</button>
      {error ? <button type="button" onClick={refresh}>Actualiser le récapitulatif</button> :
        summary && <button type="button" className={styles.confirm} disabled={pending || (bookings > 0 && !checked)} onClick={confirm}>
          {pending ? 'Suppression…' : 'Confirmer la suppression'}
        </button>}
    </div>
  </dialog>
}

export default function SupprimerAtelier(props: Props) {
  const [open, setOpen] = useState(false)
  return <>
    <button className={styles.trigger} type="button" aria-haspopup="dialog" onClick={() => setOpen(true)}>
      <Trash2 size={16} aria-hidden="true" />Supprimer l’atelier
    </button>
    {open && <Confirmation {...props} dismiss={() => setOpen(false)} />}
  </>
}
