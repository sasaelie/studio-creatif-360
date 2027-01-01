'use client'

import { useActionState, useRef, useState, type FormEvent } from 'react'
import { formatIban, validateBank, type BankDetails } from '@/lib/bank-values'
import admin from '../Admin.module.css'
import { saveBankAction } from './actions'
import styles from './Virements.module.css'

type Props = {
  details: BankDetails | null
  revision: string
  legacy: boolean
  notice?: string
  saved: boolean
}

export default function CompteVirement({ details, revision, legacy, notice, saved }: Props) {
  const [beneficiary, setBeneficiary] = useState(details?.beneficiary ?? '')
  const [iban, setIban] = useState(details ? formatIban(details.iban) : '')
  const [message, setMessage] = useState(notice)
  const [invalid, setInvalid] = useState(false)
  const [review, setReview] = useState<BankDetails>()
  const [, save, pending] = useActionState<null, FormData>(saveBankAction, null)
  const error = useRef<HTMLParagraphElement>(null)
  const summary = useRef<HTMLDivElement>(null)
  const name = useRef<HTMLInputElement>(null)

  function verify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const account = validateBank({ beneficiary, iban })
    if (!account) {
      setInvalid(true)
      requestAnimationFrame(() => error.current?.focus())
      return
    }
    setReview(account)
    requestAnimationFrame(() => summary.current?.focus())
  }

  function edit() {
    setReview(undefined)
    requestAnimationFrame(() => name.current?.focus())
  }

  if (review) return <form action={save} className={admin.form} aria-busy={pending}>
    <input type="hidden" name="beneficiary" value={review.beneficiary} />
    <input type="hidden" name="iban" value={review.iban} />
    <input type="hidden" name="revision" value={revision} />
    <input type="hidden" name="confirmed" value="yes" />
    <div ref={summary} className={styles.review} tabIndex={-1}>
      <h2>Vérifiez le compte</h2>
      <dl>
        <dt>Bénéficiaire</dt><dd>{review.beneficiary}</dd>
        <dt>IBAN</dt><dd>{formatIban(review.iban)}</dd>
      </dl>
    </div>
    <p>Les prochains virements utiliseront ces coordonnées. Les demandes déjà en cours gardent le compte indiqué au départ.</p>
    <div className={styles.actions}>
      <button className={admin.primary} disabled={pending} type="submit">{pending ? 'Enregistrement…' : 'Confirmer et enregistrer'}</button>
      <button className={admin.secondary} disabled={pending} type="button" onClick={edit}>Corriger</button>
    </div>
  </form>

  return <>
    {message && <p className={saved ? admin.success : admin.alert} role={saved ? 'status' : 'alert'}>{message}</p>}
    <p className={admin.intro}>Les participants voient ces coordonnées lorsqu’ils choisissent le virement pour un atelier qui le propose.</p>
    {legacy && <p className={admin.intro}>Le compte actuel provient des réglages du site. Vous pouvez le modifier ici.</p>}
    <form method="post" className={admin.form} onSubmit={verify} onChange={() => { setMessage(undefined); setInvalid(false) }}>
      <div className={admin.field}>
        <label htmlFor="beneficiary">Bénéficiaire</label>
        <input id="beneficiary" ref={name} name="beneficiary" required maxLength={100} spellCheck={false} autoComplete="off"
          value={beneficiary} onChange={event => setBeneficiary(event.target.value)} aria-describedby="aide-beneficiaire" />
        <p id="aide-beneficiaire">Indiquez le nom exact du titulaire tel qu’il figure sur le relevé bancaire.</p>
      </div>
      <div className={admin.field}>
        <label htmlFor="iban">IBAN</label>
        <input id="iban" name="iban" required maxLength={64} autoCapitalize="characters" spellCheck={false} autoComplete="off"
          value={iban} onChange={event => setIban(event.target.value)} aria-describedby="aide-iban" />
        <p id="aide-iban">Vous pouvez le coller avec ou sans espaces.</p>
      </div>
      {invalid && <p role="alert" ref={error} tabIndex={-1} className={admin.alert}>
        Vérifiez le nom du bénéficiaire et l’IBAN complet, y compris les deux lettres du pays.
      </p>}
      <button className={admin.primary} type="submit">Vérifier les coordonnées</button>
    </form>
  </>
}
