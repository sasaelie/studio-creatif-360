import Link from 'next/link'
import { CalendarDays } from 'lucide-react'
import buttons from '@/components/ui/ActionLink.module.css'
import ContentPage from '@/components/ui/ContentPage'
import { about } from '@/data/about'
import { getWorkshopContact, site } from '@/data/site'
import { getPublicContact } from '@/lib/contact-store'
import { pageMetadata } from '@/lib/page-metadata'

export const metadata = pageMetadata({
  path: '/notre-mission',
  title: 'Notre ASBL créative à Seraing',
  image: { src: '/atelier/table-creative.webp', alt: 'La fleur dessinée par une enfant prend forme sur le tissu à l’atelier' },
  description: 'Découvrez la mission de StudioCreatif360 à Seraing, ses cours de couture et ses projets d’ateliers de dessin et de flocage.',
})

export default async function MissionPage() {
  const contact = getWorkshopContact(await getPublicContact())
  return <ContentPage title={<>Notre ASBL <em>à Seraing</em></>} description={about.introduction}
    visual={<div data-famille="" role="img" aria-label="Trois générations de femmes autour d’une même création" />}>
    <h2>Qui anime les cours de couture ?</h2>
    {about.teacher.biography.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
    <h2>Vos premiers points <em>à la machine</em></h2>
    <p>{about.startingOut}</p>
    <p>{about.pedagogy}</p>
    <h3>Enfants et ados</h3>
    <p>{about.children}</p>
    <h3>Adultes</h3>
    <p>{about.adults}</p>
    <h3>Un cours particulier parent-enfant</h3>
    <p>{about.privateLesson}</p>
    <a className={buttons.action} href={contact.href}>Demander un cours particulier</a>
    <h2>Et après <em>le fil ?</em></h2>
    <p>{about.future}</p>
    <p>En attendant les <Link href="/cours">cours en ligne</Link>, vous pouvez transformer une chute de coton en chouchou avec notre <Link href="/patron-gratuit">patron gratuit</Link>.</p>
    <h2>Venir au Studio</h2>
    <p>Les <Link href="/ateliers/couture">groupes et tarifs de couture</Link> vous aident à choisir votre séance. Retrouvez-nous au <Link href="/localisation">{site.address[0]}, à {site.city}</Link>, près de Liège.</p>
    <Link href="/reservation" className={buttons.action}><CalendarDays size={18} aria-hidden="true" /> Choisir un atelier et réserver</Link>
  </ContentPage>
}
