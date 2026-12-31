import type { Metadata } from 'next'
import Link from 'next/link'
import AtelierForm from '@/components/reservation/AtelierForm'
import { paymentOptions } from '@/lib/payment-options'
import { paymentLabels } from '@/lib/workshop-types'
import { getEmailHref } from '@/data/site'
import { readAdminWorkshops, workshopDates, type AdminWorkshop } from '@/lib/admin-workshops'
import { studioScope } from '@/lib/studio-scope'
import { logoutAction } from '../actions'
import admin from '../Admin.module.css'
import { manageWorkshop, publishWorkshop, type WorkshopStatus } from './actions'
import styles from './Seances.module.css'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = {
  title: 'Gestion des séances',
  robots: { index: false, follow: false },
}

const notices: Record<WorkshopStatus, string> = {
  created: 'Publication réussie. Les créneaux sont visibles dans le calendrier.',
  draft: 'Brouillon enregistré. Ouvrez les inscriptions sur chaque date souhaitée.',
  paid: 'Règlement enregistré. Le billet est disponible.',
  closed: 'Inscriptions fermées. Les places déjà réservées sont conservées.',
  opened: 'Inscriptions rouvertes pour les places restantes.',
  released: 'Inscription retirée. Prévenez la personne directement.',
  conflict: 'Une séance occupe déjà cette plage horaire. Choisissez un autre créneau.',
  invalid: 'Vérifiez les informations et l’état de la séance. La date et l’heure doivent être à venir.',
  error: 'Impossible de confirmer la modification. Actualisez le planning avant de réessayer.',
}

function Notice({ status }: { status?: string | string[] }) {
  if (typeof status !== 'string' || !Object.hasOwn(notices, status)) return null
  const error = status === 'conflict' || status === 'invalid' || status === 'error'
  return <p role={error ? 'alert' : 'status'} className={error ? admin.alert : admin.success}>
    {notices[status as WorkshopStatus]}
  </p>
}

function Participants({ workshop, upcoming }: { workshop: AdminWorkshop, upcoming: boolean }) {
  return <details className={styles.people}>
    <summary>Voir les inscrits ({workshop.bookings.length})</summary>
    <ul>
      {workshop.bookings.map(person => <li key={person.id}>
        <strong>{person.first_name} {person.last_name}</strong>
        {person.guardian && <p>Responsable légal · {person.guardian}</p>}
        <a href={getEmailHref(person.email)}>{person.email}</a>
        {person.phone && <a href={'tel:' + person.phone.replace(/[^+0-9]/g, '')}>{person.phone}</a>}
        {person.payment && <p>{paymentLabels[person.payment]} · {person.paid ? 'Payé' : 'À régler'}</p>}
        {person.reference && <p>Référence · {person.reference}</p>}
        {person.payment && !person.paid && <details>
          <summary>Enregistrer le règlement</summary>
          <form action={manageWorkshop} className={styles.release}>
            <input type="hidden" name="id" value={workshop.id} />
            <input type="hidden" name="action" value="paid" />
            <input type="hidden" name="booking" value={person.id} />
            <label><input type="checkbox" name="confirm" value="yes" required />J’ai vérifié la réception du paiement.</label>
            <button type="submit" className={admin.secondary}>Confirmer le paiement</button>
          </form>
        </details>}
        {upcoming && <details>
          <summary>Libérer la place</summary>
          <form action={manageWorkshop} className={styles.release}>
            <input type="hidden" name="id" value={workshop.id} />
            <input type="hidden" name="action" value="release" />
            <input type="hidden" name="booking" value={person.id} />
            <p>Le retrait est définitif. Prévenez la personne avant de continuer.</p>
            <label><input type="checkbox" name="confirm" value="yes" required />Je confirme le retrait de cette inscription</label>
            <button type="submit" className={admin.secondary}>Confirmer le retrait</button>
          </form>
        </details>}
      </li>)}
    </ul>
  </details>
}

const schedule = new Intl.DateTimeFormat('fr-BE', {
  timeZone: 'Europe/Brussels', dateStyle: 'full', timeStyle: 'short',
})
const euro = new Intl.NumberFormat('fr-BE', { style: 'currency', currency: 'EUR' })

function Session({ workshop }: { workshop: AdminWorkshop }) {
  const upcoming = Date.parse(workshop.starts_at) > Date.now()
  const state = !upcoming ? 'Débutée' : workshop.closed ? 'Fermée' :
    workshop.bookings.length >= workshop.capacity ? 'Complète' : 'Ouverte'
  return <article className={styles.session}>
    <time dateTime={workshop.starts_at}>{schedule.format(new Date(workshop.starts_at))}</time>
    <h3>{workshop.title} · {workshop.audience}</h3>
    <p>{workshop.minutes} min · {euro.format(workshop.price_cents / 100)} par place</p>
    <p>{state} · {workshop.bookings.length} sur {workshop.capacity} places réservées</p>
    {workshop.bookings.length > 0 && <Participants workshop={workshop} upcoming={upcoming} />}
    {upcoming && <form action={manageWorkshop}>
      <input type="hidden" name="id" value={workshop.id} />
      <input type="hidden" name="action" value={workshop.closed ? 'open' : 'close'} />
      <button type="submit" className={admin.secondary}>
        {workshop.closed ? 'Rouvrir les inscriptions' : 'Fermer les inscriptions'}
      </button>
    </form>}
  </article>
}

export default async function WorkshopsPage({ searchParams }: {
  searchParams: Promise<{ status?: string | string[], groupe?: string | string[] }>
}) {
  const { status, groupe } = await searchParams
  const workshops = await readAdminWorkshops()
  return <div className={admin.section}>
    <div className={styles.content}>
      <header className={admin.heading}>
        <div>
          <p className={admin.kicker}>Administration</p>
          <h1>Les séances</h1>
        </div>
        <nav className={styles.links} aria-label="Administration de l’atelier">
          <Link href="/admin" prefetch={false}>Coordonnées</Link>
          <form action={logoutAction}><button type="submit">Se déconnecter</button></form>
        </nav>
      </header>
      <Notice status={status} />
      {studioScope() === 'preview' && <p className={admin.alert}>Mode d’essai. Utilisez des données fictives. Ces séances restent séparées du site public.</p>}
      <p className={admin.intro}>Aucun e-mail ni SMS automatique. En cas de changement, contactez directement les inscrits.</p>
      <div className={styles.layout}>
        <section aria-labelledby="titre-planning" className={styles.schedule}>
          <h2 id="titre-planning">Planning</h2>
          <div className={styles.links}>
            {workshops !== null && <a href="#nouvelle">Ajouter une séance</a>}
            <form action="/admin/seances" method="get"><button type="submit">Actualiser</button></form>
          </div>
          {workshops === null ? <p role="alert" className={admin.alert}>Planning indisponible. Actualisez la page avant toute modification.</p>
            : workshops.length === 0 ? <p>Aucune séance pour le moment.</p>
              : workshops.map(workshop => <Session key={workshop.id} workshop={workshop} />)}
        </section>
        {workshops !== null && <AtelierForm initial={groupe === 'adultes' ? 'adultes' : 'enfants'}
          dates={workshopDates()} available={paymentOptions().available} action={publishWorkshop} />}
      </div>
    </div>
  </div>
}
