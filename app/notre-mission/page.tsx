import Link from 'next/link'
import { CalendarDays } from 'lucide-react'
import buttons from '@/components/ui/ActionLink.module.css'
import ContentPage from '@/components/ui/ContentPage'
import { about } from '@/data/about'
import { site } from '@/data/site'
import { pageMetadata } from '@/lib/page-metadata'

export const metadata = pageMetadata({
  path: '/notre-mission',
  title: 'Notre ASBL créative et son histoire',
  image: { src: '/atelier/table-creative.webp', alt: 'La fleur dessinée par une enfant prend forme sur le tissu à l’atelier' },
  description: 'Découvrez l’histoire de StudioCreatif360, ses cours de couture et son futur atelier de dessin et de flocage.',
})

export default function MissionPage() {
  return <ContentPage title={<>Notre <em>ASBL</em></>} description={about.introduction}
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
    <h3>Un atelier privé, en solo ou à plusieurs</h3>
    <p>{about.privateLesson}</p>
    <Link className={buttons.action} href="/ateliers/prives">Découvrir les ateliers privés</Link>
    <h2>Et après <em>le fil ?</em></h2>
    <p>{about.future}</p>
    <p>En attendant les <Link href="/cours">cours en ligne</Link>, vous pouvez transformer une chute de coton en chouchou avec notre <Link href="/patron-gratuit">patron gratuit</Link>.</p>
    <h2>Venir au Studio</h2>
    <p>Découvrez <Link href="/ateliers/couture">les groupes et les tarifs des cours de couture pour débutants</Link>. Retrouvez-nous au <Link href="/localisation">{site.address[0]}, à {site.city}</Link>, près de Liège.</p>
    <Link href="/reservation" className={buttons.action}><CalendarDays size={18} aria-hidden="true" /> Choisir un atelier et réserver</Link>
  </ContentPage>
}
