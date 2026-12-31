import Link from 'next/link'
import { CalendarDays } from 'lucide-react'
import PlanAtelier from '@/components/atelier/PlanAtelier'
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
  return <ContentPage title={<>Où nous trouver <em>à Seraing</em></>} description="Rendez-vous rue Sous les Vignes, près de Liège. Le plan vous indique où se trouve l’atelier.">
    <PlanAtelier />
    <h2>C’est votre première visite ?</h2>
    <p>Avant de vous déplacer, vérifiez l’heure et le groupe sur votre confirmation de réservation. Les <Link href="/ateliers/couture">cours de couture</Link> pour enfants et pour adultes ont lieu séparément.</p>
    <p>Vous avez une question sur l’accès au bâtiment ou le matériel à apporter ? Écrivez-nous à <a href={getEmailHref(email)}>{email}</a>.</p>
    <Link href="/reservation" className={buttons.action}><CalendarDays size={18} aria-hidden="true" /> Réserver mon atelier</Link>
  </ContentPage>
}
