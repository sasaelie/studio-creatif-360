import type { Metadata } from 'next'
import Link from 'next/link'
import { getEmailHref, site } from '@/data/site'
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
  created: 'Séance publiée. Elle apparaît dans les disponibilités de l’accueil.',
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

function NewWorkshop({ audience }: { audience: AdminWorkshop['audience'] }) {
  const rate = audience === 'adultes' ? 'adult' : 'child'
  const { minimum, maximum } = workshopDates()
  return <section id="nouvelle" className={styles.create} aria-labelledby="titre-nouvelle">
    <h2 id="titre-nouvelle">Nouvelle séance</h2>
    <p>Choisissez le groupe pour préremplir les champs.</p>
    <nav aria-label="Modèle de séance" className={styles.choice}>
      <Link href="/admin/seances?groupe=enfants#nouvelle" aria-current={audience === 'enfants' ? 'true' : undefined}>Enfants</Link>
      <Link href="/admin/seances?groupe=adultes#nouvelle" aria-current={audience === 'adultes' ? 'true' : undefined}>Adultes</Link>
    </nav>
    <form action={publishWorkshop} className={admin.form} key={audience}>
      <input type="hidden" name="audience" value={audience} />
      <div className={admin.field}>
        <label htmlFor="title">Intitulé du cours</label>
        <input id="title" name="title" required minLength={3} maxLength={100} defaultValue="Atelier de couture" />
      </div>
      <div className={styles.fields}>
        <div className={admin.field}>
          <label htmlFor="date">Date</label>
          <input id="date" name="date" type="date" required min={minimum} max={maximum} />
        </div>
        <div className={admin.field}>
          <label htmlFor="time">Heure de début</label>
          <input id="time" name="time" type="time" min="08:00" max="21:00" aria-describedby="horaires" required />
        </div>
      </div>
      <p id="horaires" className={styles.hint}>Entre 8 h et 21 h, heure de Bruxelles.</p>
      <div className={styles.fields}>
        <div className={admin.field}>
          <label htmlFor="minutes">Durée (min)</label>
          <input id="minutes" name="minutes" type="number" inputMode="numeric" min={30} max={240} defaultValue={site.workshopHours[rate] * 60} required />
        </div>
        <div className={admin.field}>
          <label htmlFor="capacity">Places</label>
          <input id="capacity" name="capacity" type="number" inputMode="numeric" min={1} max={site.groupCapacity} defaultValue={site.groupCapacity} required />
        </div>
        <div className={admin.field}>
          <label htmlFor="price">Prix par place (€)</label>
          <input id="price" name="price" type="text" inputMode="decimal" maxLength={6} pattern="[0-9]{1,3}([,.][0-9]{1,2})?" title="De 0 à 500 euros, avec deux décimales au maximum" defaultValue={site.workshopFee[rate]} required />
        </div>
      </div>
      <button type="submit" className={admin.primary}>Publier la séance</button>
    </form>
  </section>
}

function Participants({ workshop, upcoming }: { workshop: AdminWorkshop, upcoming: boolean }) {
  return <details className={styles.people}>
    <summary>Voir les inscrits ({workshop.bookings.length})</summary>
    <ul>
      {workshop.bookings.map(person => <li key={person.id}>
        <strong>{person.first_name} {person.last_name}</strong>
        {person.guardian && <p>Responsable légal · {person.guardian}</p>}
        <a href={getEmailHref(person.email)}>{person.email}</a>
        <a href={'tel:' + person.phone.replace(/[^+0-9]/g, '')}>{person.phone}</a>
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
        {workshops !== null && <NewWorkshop audience={groupe === 'adultes' ? 'adultes' : 'enfants'} />}
      </div>
    </div>
  </div>
}
