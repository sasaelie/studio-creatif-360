'use client'

import { useActionState, useRef, useState, type FormEvent } from 'react'
import { parsePaypalMe, paypalLink } from '@/lib/paypal'
import admin from '../Admin.module.css'
import shared from '../virements/Virements.module.css'
import { savePaypalAction } from './actions'
import styles from './Paypal.module.css'

type Props = {
  handle: string | null
  revision: string
  notice?: string
  success: boolean
}

export default function ProfilPaypal({ handle, revision, notice, success }: Props) {
  const [value, setValue] = useState(handle ? paypalLink(handle) : '')
  const [message, setMessage] = useState(notice)
  const [invalid, setInvalid] = useState(false)
  const [review, setReview] = useState<{ save: string } | { disable: string }>()
  const [, save, pending] = useActionState<null, FormData>(savePaypalAction, null)
  const input = useRef<HTMLInputElement>(null)
  const summary = useRef<HTMLDivElement>(null)
  const disable = useRef<HTMLButtonElement>(null)

  function verify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const profile = parsePaypalMe(value)
    if (!profile) {
      setInvalid(true)
      input.current?.focus()
      return
    }
    setReview({ save: profile })
    requestAnimationFrame(() => summary.current?.focus())
  }

  if (review) {
    const remove = 'disable' in review
    const profile = remove ? review.disable : review.save
    return <form action={save} className={admin.form} aria-busy={pending}>
      <input type="hidden" name="revision" value={revision} />
      <input type="hidden" name="operation" value={remove ? 'disable' : 'save'} />
      <div ref={summary} className={shared.review} tabIndex={-1}>
        <h2>{remove ? 'Désactiver PayPal ?' : 'Vérifiez le bénéficiaire'}</h2>
        <p className={styles.profile}>{paypalLink(profile)}</p>
        {!remove && <a className={styles.link} href={paypalLink(profile)} target="_blank" rel="noopener noreferrer">
          Ouvrir le profil PayPal <span className="sr-only">(nouvel onglet)</span>
        </a>}
      </div>
      {remove ? <>
        <input type="hidden" name="confirmed" value="disable" />
        <p>Les nouveaux participants ne pourront plus choisir PayPal. Vérifiez que chaque séance propose un autre moyen de paiement.</p>
      </> : <>
        <input type="hidden" name="paypal" value={paypalLink(profile)} />
        <label className={styles.check}>
          <input type="checkbox" name="confirmed" value="yes" required />
          J’ai vérifié que ce profil appartient à l’ASBL.
        </label>
      </>}
      <p>Les demandes déjà en cours conservent le lien indiqué au départ.</p>
      <div className={shared.actions}>
        <button type="submit" className={admin.primary} disabled={pending}>
          {pending ? 'Enregistrement…' : remove ? 'Confirmer la désactivation' : 'Confirmer et enregistrer'}
        </button>
        <button type="button" className={admin.secondary} disabled={pending} onClick={() => {
          setReview(undefined)
          requestAnimationFrame(() => (remove ? disable : input).current?.focus())
        }}>{remove ? 'Annuler' : 'Corriger'}</button>
      </div>
    </form>
  }

  return <>
    {message && <p className={success ? admin.success : admin.alert} role={success ? 'status' : 'alert'}>{message}</p>}
    <p className={admin.intro}>Les participants règlent sur PayPal. Dans le planning, confirmez leur réservation dès que vous avez vérifié le montant et la référence sur le compte de l’ASBL.</p>
    {handle ? <p className={admin.intro}>Profil actuel <strong className={styles.profile}>{handle}</strong></p> :
      <p className={admin.intro}>PayPal est désactivé. Depuis le compte professionnel de l’ASBL,{' '}
        <a className={styles.link} target="_blank" rel="noopener noreferrer" href="https://www.paypal.com/paypalme/">
          créez votre lien PayPal.Me<span className="sr-only"> (nouvel onglet)</span>
        </a> puis copiez-le ici.
      </p>}
    <form method="post" className={admin.form} onSubmit={verify}>
      <div className={admin.field}>
        <label htmlFor="paypal">Lien PayPal.Me de l’ASBL</label>
        <input ref={input} id="paypal" name="paypal" inputMode="url" required maxLength={100}
          autoComplete="off" autoCapitalize="none" spellCheck={false} aria-invalid={invalid}
          aria-describedby={invalid ? 'erreur-paypal' : 'aide-paypal'} value={value}
          onChange={event => { setMessage(undefined); setInvalid(false); setValue(event.target.value) }} />
        <p id="aide-paypal">Collez uniquement le lien public du profil, sans montant. Gardez votre mot de passe et vos codes pour vous.</p>
      </div>
      {invalid && <p id="erreur-paypal" role="alert" className={admin.alert}>
        Le lien PayPal.Me est invalide. Copiez le lien public du profil sans montant ni paramètres.
      </p>}
      <div className={shared.actions}>
        <button type="submit" className={admin.primary}>Vérifier le lien</button>
        {handle && <button type="button" ref={disable} className={admin.secondary} onClick={() => {
          setReview({ disable: handle })
          requestAnimationFrame(() => summary.current?.focus())
        }}>Désactiver PayPal</button>}
      </div>
    </form>
  </>
}
