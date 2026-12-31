import Link from 'next/link'
import Seances from '@/components/reservation/Seances'
import { getEmailHref, getWorkshopContact, site } from '@/data/site'
import { getPublicContact } from '@/lib/contact-store'
import { pageMetadata } from '@/lib/page-metadata'
import sheet from '../ateliers/Ateliers.module.css'
import styles from './Reservation.module.css'

export const dynamic = 'force-dynamic'

export const metadata = pageMetadata({
  path: '/reservation',
  title: 'Réserver un atelier créatif à Seraing',
  description: 'Consultez les dates des cours collectifs de couture à Seraing ou contactez le Studio pour un cours particulier, un atelier privé ou un anniversaire en groupe.',
})

const requests = [
  {
    id: 'prive',
    title: 'Cours particuliers et ateliers privés',
    description: 'Un projet à vous, un moment avec votre enfant ou une après-midi entre proches ? Parlez-nous de votre idée, du nombre de participants et de vos disponibilités.',
    subject: 'Cours particulier ou atelier privé',
    message: 'Bonjour, j’aimerais organiser un atelier privé. Pourriez-vous me renseigner sur les dates et les tarifs ?',
    action: 'Demander un atelier privé',
  },
  {
    id: 'anniversaire',
    title: 'Anniversaires en groupe',
    description: 'Pour souffler les bougies autour d’une création commune, indiquez-nous la date souhaitée, l’âge et le nombre de participants.',
    subject: 'Anniversaire créatif en groupe',
    message: 'Bonjour, j’aimerais organiser un anniversaire en groupe. Pourriez-vous me renseigner sur les dates et les tarifs ?',
    action: 'Préparer un anniversaire',
  },
] as const

function requestHref(contact: Parameters<typeof getWorkshopContact>[0], request: typeof requests[number]) {
  const message = encodeURIComponent(request.message)
  return contact.whatsapp
    ? `${getWorkshopContact(contact).href}?text=${message}`
    : `${getEmailHref(contact.email, request.subject)}&body=${message}`
}

export default async function ReservationPage() {
  const contact = await getPublicContact()
  return <section className={sheet.page}>
    <div className={`${sheet.sheet} ${styles.reservation}`}>
      <Link href="/#programme" className={sheet.back}>Retour aux ateliers</Link>
      <h1>Réserver <em>un atelier</em></h1>
      <p className={sheet.intro}>Choisissez comment vous souhaitez venir à l’atelier de Seraing.</p>
      <nav className={styles.choices} aria-label="Formules de réservation">
        <a href="#collectifs">Cours collectifs <span>Voir les dates</span></a>
        {requests.map(request => <a key={request.id} href={'#' + request.id}>
          {request.title} <span>Sur demande</span>
        </a>)}
      </nav>
      <section id="collectifs" className={styles.schedule}>
        <h2>Séances de couture</h2>
        <p>Enfants et adultes apprennent lors de séances distinctes, en groupes de {site.groupCapacity} maximum.</p>
        <Seances />
      </section>
      <div className={styles.requests}>
        {requests.map(request => <section key={request.id} id={request.id}>
          <h2>{request.title}</h2>
          <p>{request.description}</p>
          <a className={sheet.action} href={requestHref(contact, request)}>{request.action}</a>
        </section>)}
      </div>
      <p className={styles.notice}>Pour ces deux formules, l’équipe vous répond pour convenir du tarif et de la date. La réservation reste à confirmer ensemble.</p>
      <section className={styles.visit}>
        <h2>Avant de venir</h2>
        <p>Retrouvez <Link href="/localisation">l’adresse et l’itinéraire vers l’atelier</Link>. Pour une première séance, demandez-nous ce qu’il faut apporter avant d’acheter du matériel.</p>
        <p>Consultez notre <Link href="/rgpd">politique de confidentialité</Link> avant de nous transmettre des informations personnelles.</p>
      </section>
    </div>
  </section>
}
