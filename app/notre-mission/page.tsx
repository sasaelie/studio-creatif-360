import Link from 'next/link'
import { CalendarDays } from 'lucide-react'
import buttons from '@/components/ui/ActionLink.module.css'
import ContentPage from '@/components/ui/ContentPage'
import { about } from '@/data/about'
import { site } from '@/data/site'
import { pageMetadata } from '@/lib/page-metadata'

export const metadata = pageMetadata({
  path: '/notre-mission',
  title: 'Assia et notre ASBL créative à Seraing',
  description: 'Rencontrez Assia et découvrez la mission de StudioCreatif360 à Seraing, ses cours de couture et ses projets d’ateliers de dessin, de tufting et de flocage.',
})

export default function MissionPage() {
  return <ContentPage title="Notre ASBL créative à Seraing" description={about.introduction}>
    <h2>Les ateliers en projet</h2>
    <p>{about.future}</p>
    <h2>Apprendre la couture à partir de zéro</h2>
    <p>{about.startingOut}</p>
    <h3>Les cours de couture pour enfants et ados</h3>
    <p>{about.children}</p>
    <h3>Les cours de couture pour adultes</h3>
    <p>{about.adults}</p>
    <h2>Une pédagogie par projet</h2>
    <p>{about.pedagogy}</p>
    <p>Pour essayer chez vous, notre guide explique <Link href="/blog/chouchou">comment coudre un chouchou avec une chute de tissu</Link>.</p>
    <h2>Horaires et tarifs des cours de couture à Seraing</h2>
    <p>Les horaires, tarifs et disponibilités de chaque atelier sont présentés dans le module de réservation.</p>
    <Link href="/reservation" className={buttons.action}><CalendarDays size={18} aria-hidden="true" /> Choisir un atelier et réserver</Link>
    <h2>Cours de couture en ligne</h2>
    <p>{about.online}</p>
    <p><Link href="/cours">Découvrir les prochains cours en ligne</Link></p>
    <h2>Qui est {about.teacher.name}, votre professeure de couture ?</h2>
    <p><strong>{about.teacher.role}</strong></p>
    {about.teacher.biography.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
    <h2>Où nous trouver à Seraing</h2>
    <p>{site.legalName}<br />{site.address.map(line => <span key={line}>{line}<br /></span>)}</p>
    <p><Link href="/localisation">Localiser l’atelier et préparer votre itinéraire.</Link></p>
    <p>Retrouvez les <Link href="/#questions">réponses aux questions fréquentes</Link> avant votre premier cours.</p>
  </ContentPage>
}
