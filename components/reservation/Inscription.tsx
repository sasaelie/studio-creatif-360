'use client'

import { useActionState, useEffect, useState } from 'react'
import { reserveSeat, type ReservationResult } from '@/app/reservation/actions'
import type { DemoSession } from '@/lib/demo-sessions'
import { confirmed, type DemoAct, type DemoHistory } from '@/lib/demo-payment'
import PaiementEssai from './PaiementEssai'
import CoordonneesVirement from './CoordonneesVirement'
import Billet from './Billet'
import { bookingMessages, formatSession, paymentLabels, type BookingStatus, type Payment, type Workshop } from '@/lib/workshop-types'
import buttons from '../ui/ActionLink.module.css'
import styles from './Seances.module.css'

export type DemoCheckout = {
  sessions: DemoSession[]
  book: (session: Workshop, payment: Payment, form: FormData) => BookingStatus
  review: (registration: string) => void
  act: DemoAct
  receipt: (registration?: string) => void
  retry?: DemoHistory
}

export type Prefill = { first: string; last: string; email: string }

type Options = {
  member?: Prefill
  session: Workshop
  request: string
  direct?: boolean
  demo?: DemoCheckout
}

export default function Inscription({ request, ...options }: Options) {
  const [nextRequest, startAnother] = useState<string>()
  return <Formulaire key={nextRequest ?? 'initial'} {...options} request={nextRequest ?? request}
    another={Boolean(nextRequest)} onAnother={() => startAnother(crypto.randomUUID())} />
}

function Formulaire({ session, request, direct, demo, another, onAnother, member }: Options & {
  another: boolean; onAnother: () => void
}) {
  const modes: Payment[] = session.payments ?? ['sur_place']
  const retry = !another && demo?.retry?.slot.id === session.id ? demo.retry.person : undefined
  const onReceipt = demo?.receipt
  const [expanded, setExpanded] = useState(false)
  const [payment, setPayment] = useState<Payment>(retry?.payment && modes.includes(retry.payment) ? retry.payment : modes[0])
  const online = session.price_cents > 0 && payment !== 'sur_place'
  const [status, submit, pending] = useActionState(async (previous: ReservationResult | null, form: FormData) => {
    if (demo) {
      const result = demo.book(session, payment, form)
      // Masquer le doublon dans le récapitulatif dès la création de la demande.
      if (result === 'booked') demo.receipt(String(form.get('request')))
      return result
    }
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
  if (status === 'booked' || status === 'booked-email' || status === 'booked-manual') {
    const slot = demo?.sessions.find(item => item.id === session.id)
    const person = slot?.bookings.find(item => item.id === requestId)
    if (demo) {
      if (!slot || !person) return null
      if (!confirmed(person, slot.price_cents)) {
        return <PaiementEssai slot={slot} person={person} act={demo.act} review={demo.review} />
      }
    }
    return <>
      <Billet ticket={{ ...session, payment: person?.payment ?? payment, paid: Boolean(person?.paid) }}
        request={requestId} demo={Boolean(demo)} />
      {status === 'booked-email' && <p role="status">Un e-mail avec votre lien personnel est en route. Pensez à vérifier vos courriers indésirables.</p>}
      {status === 'booked-manual' && <p role="alert">Votre demande est enregistrée. L’envoi de l’e-mail n’a pas pu être confirmé. Conservez le lien personnel ci-dessus, sans refaire votre inscription.</p>}
      {child && session.remaining > 0 &&
        <button className={buttons.action} type="button" onClick={onAnother}>Inscrire un autre enfant</button>}
    </>
  }
  if (status === 'full' || status === 'closed') return <p role="alert">{bookingMessages[status]}</p>
  if (!session.remaining) return <p className={styles.full}>Complet</p>
  if (!modes.length) return <p role="alert">Règlement indisponible pour cette séance. Contactez l’atelier.</p>
  const form = <form action={submit} className={styles.form} aria-busy={pending}>
      {member && <input type="hidden" name="member" value="yes" />}
      <input type="hidden" name="workshop" value={session.id} />
      <input type="hidden" name="request" value={requestId} />
      <input type="hidden" name="minor" value={child ? 'yes' : 'no'} />
      <p>{child ? 'Inscrivez un enfant à la fois. Indiquez les coordonnées du responsable légal.' : 'Une inscription par personne.'}</p>
      <div className={styles.fields}>
        <label>Prénom{child && ' de l’enfant'}<input name="first" defaultValue={demo ? retry?.first_name ?? 'Camille' : child ? '' : member?.first ?? ''} required maxLength={100} autoFocus={another} autoComplete={child ? 'off' : 'given-name'} /></label>
        <label>Nom{child && ' de l’enfant'}<input name="last" defaultValue={demo ? retry?.last_name ?? 'Exemple' : child ? '' : member?.last ?? ''} required maxLength={100} autoComplete={child ? 'off' : 'family-name'} /></label>
        {child && <label className={styles.wide}>Nom complet du responsable légal<input name="guardian" defaultValue={demo ? retry?.guardian ?? 'Dominique Exemple' : member ? (member.first + ' ' + member.last).slice(0,200) : ''} minLength={2} maxLength={200} required autoComplete="name" /></label>}
        <label className={styles.wide}>Adresse e-mail<input name="email" defaultValue={demo ? retry?.email ?? 'participant@example.test' : member?.email ?? ''} readOnly={Boolean(member)} type="email" required autoComplete={demo ? 'off' : 'email'} maxLength={254} /></label>
      </div>
      {member && <p>Cette réservation sera liée à <a href="/espace" target="_blank" rel="noopener noreferrer">votre espace</a>.</p>}
      <div className={styles.total}><span>Total pour une place</span><strong>{formatSession(session).price}</strong></div>
      <fieldset className={styles.payments} disabled={pending}>
        <legend>Règlement{demo ? ' fictif' : ''}</legend>
        {modes.map(mode => <label key={mode}>
          <input type="radio" name="payment" value={mode} checked={payment === mode} onChange={() => setPayment(mode)} />
          {paymentLabels[mode]}
        </label>)}
      </fieldset>
      {online && !demo && <p role="status">Nous retenons votre place pendant le règlement.
        Après vérification par l’équipe, vous recevrez un e-mail avec le lien vers votre QR code.</p>}
      {!demo && (direct || expanded) && session.price_cents > 0 && payment === 'virement' && modes.includes(payment) &&
        <CoordonneesVirement workshop={session.id} />}
      {child && <label className={styles.check}><input name="parental" value="yes" type="checkbox" required />Je suis responsable légal de cet enfant et j’autorise sa participation à cette séance.</label>}
      <label className={styles.check}><input name="privacy" value="yes" type="checkbox" required />
        <span>J’ai lu les <a href="/rgpd" target="_blank" rel="noopener noreferrer">informations sur mes données<span className="sr-only"> (nouvel onglet)</span></a> et j’accepte leur utilisation pour cette inscription.</span>
      </label>
      {status && <p role="alert">{bookingMessages[status]}</p>}
      <button type="submit" className={buttons.action} disabled={pending}>{pending ? 'En cours…' : online ? 'Passer au paiement' : 'Confirmer ma place'}</button>
    </form>
  return direct ? form : <details className={styles.booking} open={status || another ? true : undefined}
    onToggle={event => setExpanded(event.currentTarget.open)}>
    <summary className={buttons.action}>Réserver une place<span className="sr-only"> pour {session.title}</span></summary>
    {form}
  </details>
}
