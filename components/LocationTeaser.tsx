import Link from 'next/link'
import { MapPin } from 'lucide-react'
import buttons from '@/components/ui/ActionLink.module.css'
import Container from './ui/Container'
import { site } from '@/data/site'
import styles from './LocationTeaser.module.css'

export default function LocationTeaser() {
  return <section id="localisation" className={styles.section}>
    <Container narrow>
      <h2>Votre atelier de couture à Seraing</h2>
      <p>Retrouvez {site.legalName} au {site.address[0]}, à {site.address[1]}, près de Liège.</p>
      <Link href="/localisation" className={buttons.action}><MapPin size={18} aria-hidden="true" /> Adresse et itinéraire</Link>
    </Container>
  </section>
}
