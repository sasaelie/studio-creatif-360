import Link from 'next/link'
import Seances from '@/components/reservation/Seances'
import Calendrier from '@/components/atelier/Calendrier'
import { getEmailHref, getWorkshopContact } from '@/data/site'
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
    description: 'Une première création à quatre mains avec votre enfant ? Dites-nous ce que vous aimeriez réaliser, à combien et à quelles dates.',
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

export default async function ReservationPage({ searchParams }: {
  searchParams: Promise<{ vue?: string | string[] }>
}) {
  const [contact, params] = await Promise.all([getPublicContact(), searchParams])
  return <section className={`${sheet.page} ${styles.page}`}>
    <div className={`${sheet.sheet} ${styles.reservation}`}>
      <header className={styles.intro}>
        <div>
          <h1>Réserver <em>un atelier</em></h1>
          <p>En petit groupe à Seraing.</p>
        </div>
        <Calendrier />
      </header>
      <section id="collectifs" className={styles.schedule} aria-label="Calendrier des cours collectifs">
        <Seances organiser={params.vue === 'organiser'} />
      </section>
      <div className={styles.requests}>
        {requests.map(request => <section key={request.id} id={request.id}>
          <h2>{request.title}</h2>
          <p>{request.description}</p>
          <a className={sheet.action} href={requestHref(contact, request)}>{request.action}</a>
        </section>)}
      </div>
      <p className={styles.notice}>Pour un atelier privé ou un anniversaire, nous convenons ensemble de la date et du tarif avant de confirmer votre réservation.</p>
      <section className={styles.visit}>
        <h2>Avant de venir</h2>
        <p>Retrouvez <Link href="/localisation">l’adresse et l’itinéraire vers l’atelier</Link>. Pour une première séance, demandez-nous ce qu’il faut apporter avant d’acheter du matériel.</p>
        <p>Consultez notre <Link href="/rgpd">politique de confidentialité</Link> avant de nous transmettre des informations personnelles.</p>
      </section>
      <Link href="/#programme" className={sheet.back}>Retour aux ateliers</Link>
    </div>
  </section>
}
