import { redirect } from 'next/navigation'
import { studioScope } from '@/lib/studio-scope'
import Hero from '@/components/Hero'
import Mission from '@/components/Mission'
import Programs from '@/components/Programs'
import Faq from '@/components/Faq'
import DiscoveryRail from '@/components/DiscoveryRail'
import { discoveryCards, openingCardIndex } from '@/data/discovery'
import styles from '../Home.module.css'

export const metadata = {
  title: 'Cours de couture à Seraing · Aperçu du carrousel',
  robots: { index: false, follow: false },
  alternates: { canonical: '/' },
}

export default function FabricPreview() {
  // L’ancienne maquette ne doit jamais proposer d’inscriptions réelles.
  if (studioScope() === 'production') redirect('/')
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
