import { navigation } from '@/data/navigation'
import Container from './ui/Container'
import styles from './Footer.module.css'
import Link from 'next/link'
import Brand from './ui/Brand'
import { getEmailHref, getWorkshopContact, site } from '@/data/site'
import { getPublicContact } from '@/lib/contact-store'

export default async function Footer() {
  const contact = await getPublicContact()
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
            <a href={getEmailHref(contact.email)} className={styles.link}>{contact.email}</a>
            {contact.whatsapp && <span><a href={getWorkshopContact(contact).href} className={styles.link}>WhatsApp</a></span>}
          </address>
          {contact.note && <p>{contact.note}</p>}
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
