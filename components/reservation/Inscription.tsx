'use client'

import { useActionState, useState } from 'react'
import { reserveSeat } from '@/app/reservation/actions'
import { bookingMessages, type Workshop } from '@/lib/workshop-types'
import buttons from '../ui/ActionLink.module.css'
import styles from './Seances.module.css'

export default function Inscription({ session, request }: { session: Workshop; request: string }) {
  const [nextRequest, startAnother] = useState<string>()
  return <Formulaire key={nextRequest ?? 'initial'} session={session} request={nextRequest ?? request}
    another={Boolean(nextRequest)} onAnother={() => startAnother(crypto.randomUUID())} />
}

function Formulaire({ session, request, another, onAnother }: {
  session: Workshop; request: string; another: boolean; onAnother: () => void
}) {
  const [status, submit, pending] = useActionState(reserveSeat, null)
  // Conserver l’identifiant lors d’une nouvelle tentative après une panne réseau.
  const [requestId] = useState(request)
  const child = session.audience === 'enfants'
  if (status === 'booked') return <>
    <p className={styles.success} role="status">{bookingMessages.booked}</p>
    {child && session.remaining > 0 &&
      <button className={buttons.action} type="button" onClick={onAnother}>Inscrire un autre enfant</button>}
  </>
  if (status === 'full' || status === 'closed') return <p role="alert">{bookingMessages[status]}</p>
  if (!session.remaining) return <p className={styles.full}>Complet</p>
  return <details className={styles.booking} open={status || another ? true : undefined}>
    <summary className={buttons.action}>Réserver une place<span className="sr-only"> pour {session.title}</span></summary>
    <form action={submit} className={styles.form} aria-busy={pending}>
      <input type="hidden" name="workshop" value={session.id} />
      <input type="hidden" name="request" value={requestId} />
      <input type="hidden" name="minor" value={child ? 'yes' : 'no'} />
      <p>{child ? 'Inscrivez un enfant à la fois. Indiquez les coordonnées du responsable légal.' : 'Une inscription par personne.'} Aucun paiement en ligne.</p>
      <div className={styles.fields}>
        <label>Prénom{child && ' de l’enfant'}<input name="first" required maxLength={100} autoFocus={another} autoComplete={child ? 'off' : 'given-name'} /></label>
        <label>Nom{child && ' de l’enfant'}<input name="last" required maxLength={100} autoComplete={child ? 'off' : 'family-name'} /></label>
        {child && <label className={styles.wide}>Nom complet du responsable légal<input name="guardian" minLength={2} maxLength={200} required autoComplete="name" /></label>}
        <label>Adresse e-mail<input name="email" type="email" required autoComplete="email" maxLength={254} /></label>
        <label>Téléphone<input name="phone" type="tel" required minLength={7} maxLength={50} autoComplete="tel" /></label>
      </div>
      {child && <label className={styles.check}><input name="parental" value="yes" type="checkbox" required />Je suis responsable légal de cet enfant et j’autorise sa participation à cette séance.</label>}
      <label className={styles.check}><input name="privacy" value="yes" type="checkbox" required />
        <span>J’ai lu les <a href="/rgpd" target="_blank" rel="noopener noreferrer">informations sur mes données<span className="sr-only"> (nouvel onglet)</span></a> et j’accepte leur utilisation pour cette inscription.</span>
      </label>
      {status && <p role="alert">{bookingMessages[status]}</p>}
      <button type="submit" className={buttons.action} disabled={pending}>{pending ? 'Réservation en cours…' : 'Confirmer ma place'}</button>
    </form>
  </details>
}
