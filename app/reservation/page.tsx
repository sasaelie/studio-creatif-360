import Link from 'next/link'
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
  const params = await searchParams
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
        <p>Consultez notre <Link href="/rgpd">politique de confidentialité</Link> avant de nous transmettre des informations personnelles.</p>
      </section>
      <Link href="/#programme" className={sheet.back}>Retour aux ateliers</Link>
    </div>
  </section>
}
