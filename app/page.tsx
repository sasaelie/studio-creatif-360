import Accueil from '@/components/atelier/Accueil'
import Recit, { Rencontres } from '@/components/atelier/Recit'
import Programs from '@/components/Programs'
import Bento from '@/components/atelier/Bento'
import Fleur from '@/components/atelier/Fleur'
import Faq from '@/components/Faq'
import styles from '@/components/atelier/Accueil.module.css'
import { pageMetadata } from '@/lib/page-metadata'
import { site } from '@/data/site'

export const dynamic = 'force-dynamic'

export const metadata = pageMetadata({
  path: '/',
  title: 'Ateliers créatifs et cours de couture près de Liège',
  description: `Découvrez les cours de couture pour débutants de notre ASBL près de Liège. Enfants ${site.workshopFee.child} €, adultes ${site.workshopFee.adult} € par séance. Groupes de ${site.groupCapacity} maximum.`,
  image: { src: '/atelier/table-creative.webp', alt: 'Une enfant et deux adultes autour d’une fleur dessinée puis cousue sur du tissu' },
})

export default function Home() {
  return (
    <div className={['studio-home', styles.paper].join(' ')}>
      <Accueil />
      <Bento />
      <Programs compact />
      <Recit />
      <Rencontres />
      <Faq />
      <Fleur />
    </div>
  )
}
