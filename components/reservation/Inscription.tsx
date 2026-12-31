'use client'

import { useActionState, useEffect, useState } from 'react'
import { reserveSeat } from '@/app/reservation/actions'
import Billet from './Billet'
import type { PaymentContact } from '@/lib/ticket'
import { bookingMessages, paymentLabels, type BookingStatus, type Payment, type Workshop } from '@/lib/workshop-types'
import buttons from '../ui/ActionLink.module.css'
import styles from './Seances.module.css'

type Options = {
  session: Workshop
  request: string
  contact: PaymentContact
  direct?: boolean
  onDemo?: (session: Workshop, payment: Payment, form: FormData) => BookingStatus
  onReview?: (registration: string) => void
  onReceipt?: (registration?: string) => void
}

export default function Inscription({ request, ...options }: Options) {
  const [nextRequest, startAnother] = useState<string>()
  return <Formulaire key={nextRequest ?? 'initial'} {...options} request={nextRequest ?? request}
    another={Boolean(nextRequest)} onAnother={() => startAnother(crypto.randomUUID())} />
}

function Formulaire({ session, request, contact, direct, onDemo, onReview, onReceipt, another, onAnother }: Options & {
  another: boolean; onAnother: () => void
}) {
  const modes: Payment[] = session.payments ?? ['sur_place']
  const [payment, setPayment] = useState<Payment>(modes[0])
  const [status, submit, pending] = useActionState(async (previous: BookingStatus | null, form: FormData) => {
    if (onDemo) return onDemo(session, payment, form)
    try {
      return await reserveSeat(previous, form)
    } catch (error) {
      console.error('[Inscription.tsx > Formulaire] Envoi interrompu, type reçu', error instanceof Error ? error.name : typeof error)
      return 'unavailable' as const
    }
  }, null)
  // Conserver l’identifiant lors d’une nouvelle tentative après une panne réseau.
  const [requestId] = useState(request)
  // Le récapitulatif d’essai reprend les actions dès que le reçu quitte l’écran.
  useEffect(() => {
    if (!onReceipt || status !== 'booked') return
    onReceipt(requestId)
    return () => onReceipt(undefined)
  }, [requestId, status, onReceipt])
  const child = session.audience === 'enfants'
  if (status === 'booked') return <>
    <Billet ticket={{ ...session, payment, paid: false }} request={requestId} contact={contact} demo={Boolean(onDemo)} onReview={onReview} />
    {child && session.remaining > 0 &&
      <button className={buttons.action} type="button" onClick={onAnother}>Inscrire un autre enfant</button>}
  </>
  if (status === 'full' || status === 'closed') return <p role="alert">{bookingMessages[status]}</p>
  if (!session.remaining) return <p className={styles.full}>Complet</p>
  if (!modes.length) return <p role="alert">Règlement indisponible pour cette séance. Contactez l’atelier.</p>
  const form = <form action={submit} className={styles.form} aria-busy={pending}>
      <input type="hidden" name="workshop" value={session.id} />
      <input type="hidden" name="request" value={requestId} />
      <input type="hidden" name="minor" value={child ? 'yes' : 'no'} />
      <p>{child ? 'Inscrivez un enfant à la fois. Indiquez les coordonnées du responsable légal.' : 'Une inscription par personne.'}</p>
      <div className={styles.fields}>
        <label>Prénom{child && ' de l’enfant'}<input name="first" defaultValue={onDemo ? 'Camille' : ''} required maxLength={100} autoFocus={another} autoComplete={child ? 'off' : 'given-name'} /></label>
        <label>Nom{child && ' de l’enfant'}<input name="last" defaultValue={onDemo ? 'Exemple' : ''} required maxLength={100} autoComplete={child ? 'off' : 'family-name'} /></label>
        {child && <label className={styles.wide}>Nom complet du responsable légal<input name="guardian" defaultValue={onDemo ? 'Dominique Exemple' : ''} minLength={2} maxLength={200} required autoComplete="name" /></label>}
        <label className={styles.wide}>Adresse e-mail<input name="email" defaultValue={onDemo ? 'participant@example.test' : ''} type="email" required autoComplete={onDemo ? 'off' : 'email'} maxLength={254} /></label>
      </div>
      <fieldset className={styles.payments} disabled={pending}>
        <legend>Règlement{onDemo ? ' fictif' : ''}</legend>
        {modes.map(mode => <label key={mode}>
          <input type="radio" name="payment" value={mode} checked={payment === mode} onChange={() => setPayment(mode)} />
          {paymentLabels[mode]}
        </label>)}
      </fieldset>
      {child && <label className={styles.check}><input name="parental" value="yes" type="checkbox" required />Je suis responsable légal de cet enfant et j’autorise sa participation à cette séance.</label>}
      <label className={styles.check}><input name="privacy" value="yes" type="checkbox" required />
        <span>J’ai lu les <a href="/rgpd" target="_blank" rel="noopener noreferrer">informations sur mes données<span className="sr-only"> (nouvel onglet)</span></a> et j’accepte leur utilisation pour cette inscription.</span>
      </label>
      {status && <p role="alert">{bookingMessages[status]}</p>}
      <button type="submit" className={buttons.action} disabled={pending}>{pending ? 'Réservation en cours…' : 'Confirmer ma place'}</button>
    </form>
  return direct ? form : <details className={styles.booking} open={status || another ? true : undefined}>
    <summary className={buttons.action}>Réserver une place<span className="sr-only"> pour {session.title}</span></summary>
    {form}
  </details>
}
