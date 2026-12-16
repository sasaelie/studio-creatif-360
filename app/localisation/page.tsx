import Link from 'next/link'
import { CalendarDays, MapPin } from 'lucide-react'
import buttons from '@/components/ui/ActionLink.module.css'
import ContentPage from '@/components/ui/ContentPage'
import { getEmailHref, site } from '@/data/site'
import { getPublicContact } from '@/lib/contact-store'
import { pageMetadata } from '@/lib/page-metadata'

export const metadata = pageMetadata({
  path: '/localisation',
  title: 'Accès à l’atelier de couture de Seraing',
  description: `Préparez votre itinéraire vers ${site.legalName}, ${site.address.join(', ')}. Une question avant votre visite ? Contactez l’atelier.`,
})

export default async function LocationPage() {
  const { email } = await getPublicContact()
  const directions = 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(site.address.join(', '))
  return <ContentPage title="Où nous trouver à Seraing" description="Un atelier de couture à Seraing, près de Liège, pour apprendre et créer ensemble.">
    <h2>L’adresse de l’atelier</h2>
    <address><strong>{site.legalName}</strong><br />{site.address.map(line => <span key={line}>{line}<br /></span>)}</address>
    <a href={directions} target="_blank" rel="noopener noreferrer" className={buttons.action}><MapPin size={18} aria-hidden="true" /> Préparer mon itinéraire dans Google Maps</a>
    <h2>Avant votre première visite</h2>
    <p>Les cours accueillent les enfants et les adultes débutants, avec {site.groupCapacity} participants maximum par séance. Consultez les disponibilités et réservez votre séance dans le module avant de venir.</p>
    <p>Une question sur l’accès à l’atelier ? Écrivez-nous à <a href={getEmailHref(email)}>{email}</a>.</p>
    <p>Consultez les <Link href="/#tarifs">tarifs par séance</Link> et les <Link href="/#programme">prochaines dates à Seraing</Link>.</p>
    <Link href="/reservation" className={buttons.action}><CalendarDays size={18} aria-hidden="true" /> Réserver mon atelier</Link>
  </ContentPage>
}
