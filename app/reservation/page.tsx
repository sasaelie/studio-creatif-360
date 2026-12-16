import Link from 'next/link'
import { Mail, MessageCircle } from 'lucide-react'
import buttons from '@/components/ui/ActionLink.module.css'
import ContentPage from '@/components/ui/ContentPage'
import BookingWidget from '@/components/reservation/BookingWidget'
import { getWorkshopContact, site } from '@/data/site'
import { getPublicContact } from '@/lib/contact-store'
import { pageMetadata } from '@/lib/page-metadata'

export const metadata = pageMetadata({
  path: '/reservation',
  title: 'Réserver un cours de couture à Seraing',
  description: `Choisissez une séance de couture pour enfant (${site.workshopHours.child} h, ${site.workshopFee.child} €) ou adulte (${site.workshopHours.adult} h, ${site.workshopFee.adult} €). Consultez les dates et les places disponibles à Seraing.`,
})

export default async function ReservationPage() {
  const contact = await getPublicContact()
  const workshopContact = getWorkshopContact(contact)
  const ContactIcon = workshopContact.href.startsWith('mailto:') ? Mail : MessageCircle
  return <ContentPage title="Réserver un cours de couture à Seraing" description={`Vous débutez ? Alyssia vous accompagne en groupe de ${site.groupCapacity} personnes maximum.`} backHref="/#programme" backLabel="Retour aux ateliers">
    <p>Pour les enfants, la séance dure {site.workshopHours.child} h et coûte {site.workshopFee.child} €. Pour les adultes, comptez {site.workshopHours.adult} h et {site.workshopFee.adult} €. Sélectionnez votre atelier pour voir les créneaux disponibles.</p>
    <p><a href={workshopContact.href} className={buttons.action}>
      <ContactIcon size={18} aria-hidden="true" /> {workshopContact.label}
    </a></p>
    <BookingWidget email={contact.email} />
    <h2>Avant de venir</h2>
    <p>Retrouvez <Link href="/localisation">l’adresse et l’itinéraire vers l’atelier</Link>. Pour une première séance, demandez-nous ce qu’il faut apporter avant d’acheter du matériel.</p>
    <p>Consultez notre <Link href="/rgpd">politique de confidentialité</Link> avant de nous transmettre des informations personnelles.</p>
  </ContentPage>
}
