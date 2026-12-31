import ContentPage from '@/components/ui/ContentPage'
import { Consultation } from '@/components/reservation/Billet'
import { isAdmin } from '@/lib/admin-session'
import { studioScope } from '@/lib/studio-scope'
import { getPublicContact } from '@/lib/contact-store'
import { paymentOptions } from '@/lib/payment-options'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Ma réservation', robots: { index: false, follow: false }, referrer: 'no-referrer' as const }

export default async function TicketPage() {
  const { whatsapp } = await getPublicContact()
  const { iban, paypal } = paymentOptions()
  // L’essai local de l’organisateur peut ouvrir une copie sans inscription réelle.
  const preview = studioScope() === 'preview' || await isAdmin().catch(error => {
    console.error('[billet/page.tsx > TicketPage] Vérification indisponible, type reçu', typeof error)
    return false
  })
  return <ContentPage title={<>Ma <em>réservation</em></>} backHref="/reservation" backLabel="Voir les ateliers">
    <Consultation preview={preview} contact={{ whatsapp, iban, paypal }} />
  </ContentPage>
}
