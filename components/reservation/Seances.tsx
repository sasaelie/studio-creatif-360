import { Suspense } from 'react'
import { headers } from 'next/headers'
import { bookingMember } from '@/lib/member-session'
import { randomUUID } from 'node:crypto'
import Link from 'next/link'
import { brusselsDate } from '@/lib/calendar-dates'
import { paymentOptions } from '@/lib/payment-options'
import { getWorkshopContact } from '@/data/site'
import { getPublicContact } from '@/lib/contact-store'
import { listWorkshops } from '@/lib/workshops'
import { formatSession } from '@/lib/workshop-types'
import { studioScope } from '@/lib/studio-scope'
import FicheCours from './FicheCours'
import Inscription from './Inscription'
import Planning from './Planning'
import DemoAteliers from './DemoAteliers'
import CalendrierInteractif from './CalendrierInteractif'
import styles from './Seances.module.css'
import buttons from '../ui/ActionLink.module.css'

type ScheduleProps = { compact?: boolean; organiser?: boolean; paymentExample?: boolean }

export default async function Seances(props: ScheduleProps) {
  // En accès direct, les dates doivent être lisibles dans le HTML sans JavaScript.
  // Garder le même arbre après une action serveur pour que la mise à jour des
  // places ne démonte pas le reçu du participant ou sa demande de paiement.
  const direct = (await headers()).get('sec-fetch-dest') !== 'empty'
  const loading = <div className={styles.empty}>
    <p className={styles.loading} role="status">Chargement des ateliers…</p>
  </div>
  return <Suspense fallback={loading}>{direct ? await Schedule(props) : <Schedule {...props} />}</Suspense>
}

async function Schedule({ compact = false, organiser = false, paymentExample = false }: ScheduleProps) {
  const today = brusselsDate(new Date())
  // Ne jamais envoyer les entrées de l’essai à la base du Studio.
  const demo = studioScope() === 'preview' && process.env.STUDIO_E2E !== '1' &&
    (process.env.STUDIO_DEMO === '1' || process.env.VERCEL_ENV === 'preview' && process.env.STUDIO_DEMO !== '0')
  if (demo) return <div data-seances="" className={styles.list}>
    {compact ? <div className={styles.empty}>
      <Link href="/reservation" className={buttons.action}>Essayer le calendrier des ateliers</Link>
    </div> : <CalendrierInteractif><DemoAteliers today={today} organiser={organiser} paymentExample={paymentExample} /></CalendrierInteractif>}
  </div>
  const [rows, contact, { available }, session] = await Promise.all([listWorkshops(), getPublicContact(), paymentOptions(), bookingMember()])
  const profile = session?.profile
  const member = profile ? { first: profile.first, last: profile.last, email: profile.email } : undefined
  const sessions = rows?.map(row => ({ ...row, payments: row.payments?.filter(method => available.includes(method)) }))
  const action = getWorkshopContact(contact)
  return <div data-seances="" className={styles.list}>
    {!sessions?.length ? <div className={styles.empty}>
      <p role="status">{!sessions ? 'Le calendrier n’a pas pu être chargé.' :
        compact ? 'Les prochaines dates seront annoncées ici.' : 'Les prochaines dates des ateliers en groupe seront annoncées ici.'}</p>
      {(!sessions || !compact) && <div className={styles.options}>
        {/* Un lien classique redemande le planning au serveur, même sans JavaScript. */}
        {!sessions && <a className={buttons.action} href="/reservation">Réessayer</a>}
        {!compact && <a className={buttons.action} href={action.href} aria-label={action.label}>Poser une question</a>}
      </div>}
    </div> : <>
      {studioScope() === 'preview' && <p className={styles.preview}>Aperçu de démonstration. Utilisez des coordonnées fictives. Aucune inscription réelle.</p>}
      {!compact && <p className={styles.guide}>{sessions.some(slot => slot.remaining > 0)
        ? 'Choisissez votre groupe, puis une date.' : 'Toutes les séances sont complètes pour le moment.'}</p>}
      {!compact ? <CalendrierInteractif><Planning today={today} sessions={sessions} member={member} /></CalendrierInteractif> : sessions.slice(0, 3).map(session => {
        const { day, start, end, price } = formatSession(session)
        return <article className={styles.session} key={session.id}>
          <div className={styles.overview}>
            <div>
              <time dateTime={session.starts_at}>{day} · {start} – {end}</time>
              <h3>{session.title}</h3>
              <p>{session.audience === 'enfants' ? 'Enfants' : 'Adultes'} · {session.minutes / 60 % 1 === 0 ? session.minutes / 60 + ' h' : session.minutes + ' min'} · {price} par personne</p>
            </div>
            {session.remaining > 0 && <span className={styles.count}>{session.remaining === 1 ? 'Dernière place' : session.remaining + ' places libres'}</span>}
          </div>
          <FicheCours course={session} compact />
          <Inscription member={member} session={session} request={randomUUID()} />
        </article>
      })}
      {compact && sessions.length > 3 && <Link href="/reservation" className={buttons.action}>Toutes les dates</Link>}
    </>}
  </div>
}
