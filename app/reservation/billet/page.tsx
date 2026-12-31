import ContentPage from '@/components/ui/ContentPage'
import { Consultation } from '@/components/reservation/Billet'
import { studioScope } from '@/lib/studio-scope'
import { getPublicContact } from '@/lib/contact-store'
import { paymentOptions } from '@/lib/payment-options'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Mon billet d’atelier', robots: { index: false, follow: false }, referrer: 'no-referrer' as const }

export default async function TicketPage() {
  const { whatsapp } = await getPublicContact()
  const { iban, paypal } = paymentOptions()
  return <ContentPage title={<>Mon billet <em>d’atelier</em></>} backHref="/reservation" backLabel="Voir les ateliers">
    <Consultation preview={studioScope() === 'preview'} contact={{ whatsapp, iban, paypal }} />
  </ContentPage>
}
