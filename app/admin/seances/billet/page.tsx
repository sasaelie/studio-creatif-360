import { Consultation } from '@/components/reservation/Billet'
import ContentPage from '@/components/ui/ContentPage'
import { workshopAdmin } from '@/lib/admin-workshops'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Réservation d’essai', robots: { index: false, follow: false }, referrer: 'no-referrer' as const }

export default async function DemoTicketPage() {
  // Le cookie de l’équipe reste limité aux pages /admin.
  await workshopAdmin()
  return <ContentPage title={<>Réservation <em>d’essai</em></>} backHref="/admin/seances" backLabel="Retour au planning">
    <Consultation preview />
  </ContentPage>
}
