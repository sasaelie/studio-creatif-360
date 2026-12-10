import Link from 'next/link'
import ContentPage from '@/components/ui/ContentPage'
import BookingWidget from '@/components/reservation/BookingWidget'
import { getWorkshopContact } from '@/data/site'
import { getPublicContact } from '@/lib/contact-store'

export const metadata = { title: 'Réserver un cours de couture à Seraing', description: 'Consultez les ateliers de couture de StudioCreatif360 à Seraing, choisissez une séance et suivez les étapes de réservation dans le module intégré.', alternates: { canonical: '/reservation' } }

export default async function ReservationPage() {
  const contact = await getPublicContact()
  const workshopContact = getWorkshopContact(contact)
  return <ContentPage title="Réservez votre prochain atelier" description="Choisissez votre activité, consultez les disponibilités et suivez les étapes de réservation." backHref="/#programme" backLabel="Retour aux ateliers">
    <p><a href={workshopContact.href} className="button-secondary">{workshopContact.label}</a></p>
    <BookingWidget email={contact.email} />
    <p>Consultez notre <Link href="/rgpd">politique de confidentialité</Link> avant de nous transmettre des informations personnelles.</p>
  </ContentPage>
}
