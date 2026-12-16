import Hero from '@/components/Hero'
import Mission from '@/components/Mission'
import Programs from '@/components/Programs'
import DiscoveryRail from '@/components/DiscoveryRail'
import { discoveryCards, openingCardIndex } from '@/data/discovery'
import Faq from '@/components/Faq'
import styles from './Home.module.css'
import { pageMetadata } from '@/lib/page-metadata'
import { site } from '@/data/site'

export const metadata = pageMetadata({
  path: '/',
  title: 'Cours de couture à Seraing pour débutants',
  description: `Apprenez à coudre à Seraing, près de Liège, avec Alyssia Wilkins. Enfants ${site.workshopFee.child} €, adultes ${site.workshopFee.adult} € par séance. Groupes de ${site.groupCapacity} personnes maximum.`,
})

export default function Home() {
  return (
    <div className="studio-home">
      <div className={styles.opening}>
        <div aria-hidden="true" className={styles.satin} data-parallax="satin" />
        <Hero />
        <DiscoveryRail discoveryCards={discoveryCards} startIndex={openingCardIndex} />
      </div>
      <Programs />
      <Mission />
      <Faq />
    </div>
  )
}
