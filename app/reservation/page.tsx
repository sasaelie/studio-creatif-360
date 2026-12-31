import Link from 'next/link'
import ContentPage from '@/components/ui/ContentPage'
import Seances from '@/components/reservation/Seances'
import { site } from '@/data/site'
import { pageMetadata } from '@/lib/page-metadata'

export const dynamic = 'force-dynamic'

export const metadata = pageMetadata({
  path: '/reservation',
  title: 'Réserver un cours de couture à Seraing',
  description: `Réservez une séance de couture à Seraing pour enfants ou adultes, en groupe de ${site.groupCapacity} maximum. Consultez les dates, les tarifs et les places disponibles.`,
})

export default function ReservationPage() {
  return <ContentPage title="Réserver un cours de couture à Seraing" description={`Vous débutez ? Notre équipe vous accompagne en groupe de ${site.groupCapacity} personnes maximum.`} backHref="/#programme" backLabel="Retour aux ateliers">
    <Seances />
    <h2>Avant de venir</h2>
    <p>Retrouvez <Link href="/localisation">l’adresse et l’itinéraire vers l’atelier</Link>. Pour une première séance, demandez-nous ce qu’il faut apporter avant d’acheter du matériel.</p>
    <p>Consultez notre <Link href="/rgpd">politique de confidentialité</Link> avant de nous transmettre des informations personnelles.</p>
  </ContentPage>
}
