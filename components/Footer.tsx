import { navigation } from '@/data/navigation'
import Container from './ui/Container'
import styles from './Footer.module.css'
import Link from 'next/link'
import Brand from './ui/Brand'
import { site } from '@/data/site'

export default function Footer() {
  return (
    <footer className={styles.footer}>
      <Container className={styles.layout}>
        <div className={styles.brand}>
          <Link href="/" aria-label="Studio Créatif 360 — accueil"><Brand /></Link>
        </div>
        <nav aria-label="Navigation du pied de page">
          <h2 className={styles.heading}>Le studio</h2>
          <ul className={styles.links}>
            {navigation.map(item => <li key={item.href}><Link href={item.href} className={styles.link}>{item.label}</Link></li>)}
          </ul>
        </nav>
        <div id="localisation">
          <h2 className={styles.heading}>Contact</h2>
          <address className={styles.contact}>
            {site.address.map(line => <span key={line}>{line}</span>)}
            <a href={`mailto:${site.email}`} className={styles.link}>{site.email}</a>
          </address>
          <Link href="/localisation" className={styles.link}>Adresse et itinéraire</Link>
        </div>
        <div className={styles.legal}>
          <p>N° d’entreprise : {site.companyNumber}</p>
          <ul className={styles.links}>
            <li><Link href="/mentions-legales" className={styles.link}>Mentions légales</Link></li>
            <li><Link href="/rgpd" className={styles.link}>Confidentialité</Link></li>
          </ul>
        </div>
      </Container>
    </footer>
  )
}
