import Link from 'next/link'
import { getEmailHref } from '@/data/site'
import { getPublicContact } from '@/lib/contact-store'
import Seances from '@/components/reservation/Seances'
import Calendrier from '@/components/atelier/Calendrier'
import { pageMetadata } from '@/lib/page-metadata'
import sheet from '../ateliers/Ateliers.module.css'
import styles from './Reservation.module.css'
import AnciennesDemandes from './AnciennesDemandes'

export const dynamic = 'force-dynamic'

export const metadata = pageMetadata({
  path: '/reservation',
  title: 'Réserver un atelier créatif',
  description: 'Consultez les dates, les horaires et les places disponibles pour les cours collectifs du Studio. Choisissez votre séance et réservez en ligne.',
})

export default async function ReservationPage({ searchParams }: {
  searchParams: Promise<{ vue?: string | string[] }>
}) {
  const [params, { email }] = await Promise.all([searchParams, getPublicContact()])
  return <section className={`${sheet.page} ${styles.page}`}>
    <div className={`${sheet.sheet} ${styles.reservation}`}>
      <AnciennesDemandes />
      <header className={styles.intro}>
        <div>
          <h1>
            <span className={styles.participant}>Réserver <em>un atelier</em></span>
            <span className={styles.organiser}>Planning <em>des ateliers</em></span>
          </h1>
          <p>Choisissez votre groupe, puis une date.</p>
        </div>
        <Calendrier />
      </header>
      <section id="collectifs" className={styles.schedule} aria-label="Calendrier des cours collectifs">
        <Seances organiser={params.vue === 'organiser'} paymentExample={params.vue === 'paiement'} />
      </section>
      <section className={styles.visit}>
        <h2>Avant de venir</h2>
        <p>Retrouvez <Link href="/localisation">l’adresse et l’itinéraire vers l’atelier</Link>. Pour une première séance, demandez-nous ce qu’il faut apporter avant d’acheter du matériel.</p>
        <p>Un empêchement ? Pour annuler, reporter une séance ou demander un remboursement, <a href={getEmailHref(email, 'Ma réservation au Studio')}>écrivez à l’atelier</a> avec la date et la référence de votre réservation. Gardez votre QR code et vos coordonnées bancaires pour vous.</p>
        <p>Consultez notre <Link href="/rgpd">politique de confidentialité</Link> avant de nous transmettre des informations personnelles.</p>
      </section>
      <Link href="/#programme" className={sheet.back}>Retour aux ateliers</Link>
    </div>
  </section>
}
