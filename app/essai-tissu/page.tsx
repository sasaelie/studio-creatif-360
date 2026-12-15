import Hero from '@/components/Hero'
import Mission from '@/components/Mission'
import Programs from '@/components/Programs'
import Faq from '@/components/Faq'
import FabricTable from '@/components/textile/FabricTable'
import styles from '../Home.module.css'

export const metadata = {
  title: 'Cours de couture à Seraing · Essai textile',
  robots: { index: false, follow: false },
  alternates: { canonical: '/' },
}

export default function FabricPreview() {
  return (
    <div className="studio-home">
      <div className={styles.opening}>
        <Hero />
        <FabricTable />
      </div>
      <Programs />
      <Mission />
      <Faq />
    </div>
  )
}
