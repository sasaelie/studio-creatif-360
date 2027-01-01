import ContentPage from '@/components/ui/ContentPage'
import { Consultation } from '@/components/reservation/Billet'
import { studioScope } from '@/lib/studio-scope'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Ma réservation', robots: { index: false, follow: false }, referrer: 'no-referrer' as const }

export default async function TicketPage() {
  return <ContentPage title={<>Ma <em>réservation</em></>} backHref="/reservation" backLabel="Voir les ateliers">
    <Consultation preview={studioScope() === 'preview'} />
  </ContentPage>
}
