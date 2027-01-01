'use client'

import { useActionState, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { ChevronDown, Users } from 'lucide-react'
import { getEmailHref } from '@/data/site'
import { canApproveTransfer, confirmed } from '@/lib/demo-payment'
import { brusselsDate } from '@/lib/calendar-dates'
import { needsReview, submitted, type AdminWorkshop, type BookingActions, type Participant, type SeriesActions } from '@/lib/organiser'
import { formatSession, paymentLabels } from '@/lib/workshop-types'
import { PreuveOrganisateur } from './PreuveVirement'
import PartageBillet from './PartageBillet'
import VirementOrganisateur from './VirementOrganisateur'
import SupprimerAtelier from './SupprimerAtelier'
import styles from './FicheSeance.module.css'

type Props = BookingActions & { session: AdminWorkshop }

export function pendingCount(session: AdminWorkshop) {
  return session.bookings.filter(person => !confirmed(person, session.price_cents)).length
}

function JustificatifIndisponible() {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  return <>
    <p role="status">Impossible de vérifier si un justificatif a été envoyé. Vous pouvez vérifier le crédit sur le compte de l’ASBL.</p>
    <button type="button" className={styles.subtle} disabled={pending} onClick={() => startTransition(() => router.refresh())}>
      {pending ? 'Actualisation…' : 'Actualiser les justificatifs'}
    </button>
  </>
}

function Commande({ session, manage, operation, label, person, viewed }: Pick<Props, 'manage' | 'session'> & {
  operation: 'paid' | 'release' | 'open' | 'close'
  label: string
  viewed?: boolean
  person?: Participant
}) {
  const [, run, pending] = useActionState(async (_: void, data: FormData) => manage(data), undefined)
  const removal = operation === 'release'
  return <form action={run} className={styles.command} aria-busy={pending}>
    <input type="hidden" name="id" value={session.id} />
    <input type="hidden" name="day" value={brusselsDate(session.starts_at)} />
    <input type="hidden" name="action" value={operation} />
    {person && <>
      <input type="hidden" name="booking" value={person.id} />
      <label><input type="checkbox" name="confirm" value="yes" required />
        {removal ? 'Je confirme le retrait de cette inscription' : viewed ? 'J’ai vérifié le virement ou la preuve présentée et je confirme cette place.' : 'J’ai vérifié la réception du paiement.'}
      </label>
    </>}
    <button className={person && !removal ? styles.main : styles.subtle} disabled={pending}>
      {pending ? 'Enregistrement…' : label}
    </button>
  </form>
}

const stageLabels = {
  checkout: 'Paiement en attente',
  paypal_pending: 'En attente de PayPal',
  proof: 'Justificatif reçu',
  requested: 'Nouveau justificatif demandé',
  confirmed: 'Réservation confirmée',
}

function EtatPaiement({ person, price }: { person: Participant; price: number }) {
  const stage = person.stage
  const awaiting = needsReview(person, price)
  const method = paymentLabels[person.payment ?? 'sur_place']
  const payment = !price ? 'Gratuit' : person.paid ? method + (person.payment === 'virement' && !person.stage ? ' · Validé' : ' · Payé') : awaiting ? method + ' · À vérifier' :
    stage === 'confirmed' ? 'À régler sur place' : stage ? method : method + ' · À régler'

  return <>
    {stage && <p className={styles.status} data-stage={stage}>{stageLabels[stage]}</p>}
    <p className={stage ? styles.payment : styles.method} data-review={awaiting}>{payment}</p>
  </>
}

export function Inscrit({ session, person, upcoming, manage, simulateDelivery, loadTicket, demoAct }: Props & {
  person: Participant; upcoming: boolean
}) {
  const awaiting = needsReview(person, session.price_cents)
  const transfer = person.payment === 'virement'
  const pendingTransfer = !demoAct && !simulateDelivery && transfer && awaiting && !person.stage
  const pastProof = pendingTransfer && person.hasProof && Date.parse(session.starts_at) + session.minutes * 60_000 <= Date.now()
  const [viewed, setViewed] = useState(false)
  const { price } = formatSession(session)
  const ready = confirmed(person, session.price_cents)
  const canRecord = !demoAct || canApproveTransfer(person) || person.payment === 'sur_place'
  const record = canRecord && person.payment && !person.paid && session.price_cents > 0 &&
    <details className={styles.validation}>
      <summary>{transfer ? 'Confirmer le virement' : person.payment === 'paypal' ? 'Confirmer le paiement PayPal' : 'Enregistrer le règlement'}</summary>
      <p>Montant attendu pour {person.first_name} · {price}</p>
      {person.payment === 'paypal' && <p>Dans l’activité PayPal de l’ASBL, vérifiez la référence, le montant en euros et le statut « Terminé ». Si le paiement est en attente, attendez sa confirmation.</p>}
      {transfer && <p>{viewed
        ? 'Une capture ne garantit pas la réception du virement. Si vous acceptez la preuve, la place sera confirmée et le QR code envoyé. Vérifiez ensuite le crédit auprès de la banque.'
        : 'Vérifiez que le montant est arrivé sur le compte de l’ASBL. Si le virement est en cours, la place reste retenue.'}</p>}
      <Commande viewed={viewed} person={person} session={session} manage={manage} operation="paid" label="Confirmer le paiement" />
    </details>
  return <li className={styles.person} data-registration={person.id}>
    <strong>{person.first_name} {person.last_name}</strong>
    {person.guardian && <p>Responsable légal · {person.guardian}</p>}
    {simulateDelivery ? <p>{person.email}</p> : <a href={getEmailHref(person.email)}>{person.email}</a>}
    {person.phone && <a href={'tel:' + person.phone.replace(/[^+0-9]/g, '')}>{person.phone}</a>}
    <EtatPaiement person={person} price={session.price_cents} />
    {person.reference && <p>Référence · {person.reference}{person.stage && <> · {price}</>}</p>}
    {pendingTransfer && (person.hasProof === undefined ? <JustificatifIndisponible /> : person.hasProof
      ? <PreuveOrganisateur workshop={session.id} booking={person.id} onViewed={() => setViewed(true)} />
      : <p>Aucun justificatif envoyé.</p>)}
    {demoAct && transfer && (awaiting || person.stage === 'requested')
      ? <VirementOrganisateur key={person.stage} workshop={session.id} person={person} price={price} act={demoAct}>
        {record}
      </VirementOrganisateur>
      : record}
    {ready && <PartageBillet key={person.paid ? 'paid' : 'due'} session={session} person={person} loadTicket={loadTicket} simulateDelivery={simulateDelivery} />}
    {((upcoming && (!person.stage || ready)) || pastProof) && <details className={styles.removal}>
      <summary>{pastProof ? 'Retirer la demande sans valider le paiement' : 'Libérer la place'}</summary>
      <p>{pastProof ? 'Cette séance est terminée. Le retrait supprime définitivement la demande et son justificatif sans enregistrer de paiement.' :
        'Le retrait annule cette réservation.'} Prévenez la personne avant de continuer.</p>
      {demoAct && person.paid && session.price_cents > 0 &&
        <p>Le paiement sera signalé dans l’historique pour examiner le remboursement.</p>}
      <Commande person={person} session={session} manage={manage} operation="release" label="Confirmer le retrait" />
    </details>}
  </li>
}

export default function FicheSeance(props: Props & SeriesActions) {
  const { session, manage, simulateDelivery } = props
  const upcoming = Date.parse(session.starts_at) > Date.now()
  const { start, end, price } = formatSession(session)
  const count = session.bookings.length
  const roster = session.bookings.filter(submitted)
  const held = pendingCount(session)
  const pending = session.bookings.filter(person => needsReview(person, session.price_cents)).length
  const state = !upcoming ? 'Débutée' : session.draft ? 'Brouillon' : session.closed ? 'Fermée' :
    count === session.capacity ? 'Complète' : 'Ouverte'
  return <article className={styles.session} data-workshop={session.id} data-demo-session={simulateDelivery ? session.id : undefined}>
    <header>
      <time dateTime={session.starts_at}>{start} – {end}</time>
      <span>{state}</span>
    </header>
    <h4>{session.title} · {session.audience}</h4>
    <p>{price} la place · {held > 0 ? <>{count} place{count > 1 ? 's' : ''} sur {session.capacity}, dont {held} en attente</> : count
      ? count + (count > 1 ? ' inscrits sur ' : ' inscrit sur ') + session.capacity
      : 'Aucun inscrit · ' + session.capacity + (session.capacity > 1 ? ' places' : ' place')}</p>
    {roster.length > 0 && <details className={styles.roster}>
      <summary>
        <span><Users size={18} aria-hidden="true" />Voir les inscrits ({roster.length})</span>
        <ChevronDown size={18} aria-hidden="true" />
        {pending > 0 && <small>{pending} {pending > 1 ? 'règlements' : 'règlement'} à vérifier</small>}
      </summary>
      <ul>{roster.map(person => <Inscrit key={person.id} person={person} upcoming={upcoming} {...props} />)}</ul>
    </details>}
    {upcoming && <Commande manage={manage} session={session} operation={session.closed ? 'open' : 'close'}
      label={session.draft ? 'Publier la séance' : session.closed ? 'Rouvrir les inscriptions' : 'Fermer les inscriptions'} />}
    <SupprimerAtelier session={session} loadSeries={props.loadSeries} deleteSeries={props.deleteSeries} />
  </article>
}
