'use client'

import { useEffect, useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { bankForTicket, bankForWorkshop } from '@/app/reservation/virement'
import { formatIban, type BankDetails } from '@/lib/bank-values'
import { reference } from '@/lib/ticket'
import payment from './PaiementEssai.module.css'
import styles from './CoordonneesVirement.module.css'

export function CopyField({ label, value, copyLabel, plain = value, inline }: {
  label: string; value: string; copyLabel: string; plain?: string; inline?: boolean
}) {
  const [copied, setCopied] = useState<'done' | 'manual'>()
  useEffect(() => {
    if (copied !== 'done') return
    const timeout = window.setTimeout(() => setCopied(undefined), 2200)
    return () => window.clearTimeout(timeout)
  }, [copied])
  async function copy() {
    try {
      await navigator.clipboard.writeText(plain)
      setCopied('done')
    } catch (error) {
      console.warn('[CoordonneesVirement.tsx > copy] Copie indisponible, type reçu', typeof error)
      setCopied('manual')
    }
  }
  return <div className={payment.copyField}>
    <div className={inline ? styles.inline : undefined}><span>{label}{inline && ' · '}</span><strong>{value}</strong></div>
    <button type="button" aria-label={copyLabel} title={copyLabel} onClick={copy} data-copied={copied === 'done'}>
      {copied === 'done' ? <Check size={18} aria-hidden="true" /> : <Copy size={17} aria-hidden="true" />}
    </button>
    <span role="status" className={copied === 'manual' ? undefined : 'sr-only'}>
      {copied === 'done' ? label + ' · Copié' : copied === 'manual' ? 'Sélectionnez le texte pour le copier.' : ''}
    </span>
  </div>
}

type Props = { workshop: string } | { request: string }

export default function CoordonneesVirement(props: Props) {
  const ticket = 'request' in props
  const id = ticket ? props.request : props.workshop
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState<{ id: string; bank: BankDetails | null }>()
  const bank = result?.id === id ? result.bank : undefined

  useEffect(() => {
    // Une réservation en attente conserve le destinataire indiqué à sa création.
    let active = true
    const load = ticket ? bankForTicket : bankForWorkshop
    load(id).then(bank => {
      if (active) setResult({ id, bank })
    }).catch(error => {
      console.error('[CoordonneesVirement.tsx > load] Lecture indisponible, type reçu', typeof error)
      if (active) setResult({ id, bank: null })
    })
    return () => { active = false }
  }, [ticket, id, attempt])

  return <section className={styles.account} aria-label="Coordonnées de virement">
    {bank === undefined ? <p role="status">Chargement des coordonnées de virement…</p> : !bank ? <>
      <p role="alert">Coordonnées indisponibles. Contactez l’atelier avant tout virement.</p>
      <button className={styles.retry} type="button" onClick={() => {
        setResult(undefined)
        setAttempt(count => count + 1)
      }}>Réessayer</button>
    </> : <>
      <p>{ticket
        ? 'Indiquez la communication ci-dessous dans votre application bancaire.'
        : 'Attendez votre référence de réservation avant de faire le virement.'}</p>
      <CopyField label="Bénéficiaire" value={bank.beneficiary} copyLabel="Copier le bénéficiaire" />
      <CopyField label="IBAN" value={formatIban(bank.iban)} plain={bank.iban} copyLabel="Copier l’IBAN" />
      {ticket && <CopyField label="Communication" value={reference(id)} copyLabel="Copier la communication" inline />}
    </>}
  </section>
}
