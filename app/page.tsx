import Accueil from '@/components/atelier/Accueil'
import Recit, { Rencontres } from '@/components/atelier/Recit'
import Programs from '@/components/Programs'
import DiscoveryRail from '@/components/DiscoveryRail'
import { discoveryCards, openingCardIndex } from '@/data/discovery'
import Faq from '@/components/Faq'
import styles from '@/components/atelier/Accueil.module.css'
import { pageMetadata } from '@/lib/page-metadata'
import { site } from '@/data/site'

export const dynamic = 'force-dynamic'

export const metadata = pageMetadata({
  path: '/',
  title: 'Ateliers créatifs et cours de couture à Seraing',
  description: `Découvrez notre ASBL près de Liège et ses cours de couture à Seraing pour débutants. Enfants ${site.workshopFee.child} €, adultes ${site.workshopFee.adult} € par séance. Groupes de ${site.groupCapacity} maximum.`,
  image: { src: '/atelier/table-creative.webp', alt: 'Du dessin à la couture, les ateliers créatifs de StudioCreatif360 à Seraing' },
})

export default function Home() {
  return (
    <div className={['studio-home', styles.paper].join(' ')}>
      <Accueil />
      <div id="couture" className={styles.notebook}>
        <h2>Le carnet <em>de couture</em></h2>
        <p>Un premier projet, des gestes à essayer et quelques conseils de l’atelier.</p>
        <DiscoveryRail discoveryCards={discoveryCards} startIndex={openingCardIndex} />
      </div>
      <Programs />
      <Recit />
      <Rencontres />
      <Faq />
    </div>
  )
}
