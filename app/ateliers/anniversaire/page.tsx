import Link from 'next/link'
import { Mail, MessageCircle } from 'lucide-react'
import Inclinaison from '@/components/motion/Inclinaison'
import { getEmailHref, getWorkshopContact, site } from '@/data/site'
import { getPublicContact } from '@/lib/contact-store'
import { pageMetadata } from '@/lib/page-metadata'
import GateauCouture from './GateauCouture'
import styles from './Anniversaire.module.css'

export const metadata = pageMetadata({
  path: '/ateliers/anniversaire',
  title: 'Anniversaire entre amis · Cours de couture privé à Liège',
  description: `Offrez un cours de couture avec une animatrice. Les ${site.groupCapacity} places sont réservées à votre groupe, avec une pause en privé pour souffler les bougies.`,
  image: { src: '/atelier/table-creative.webp', alt: 'Un moment de création autour de la table de couture du Studio' },
})

async function DemandeAnniversaire() {
  const contact = await getPublicContact()
  const message = encodeURIComponent('Bonjour, j’aimerais organiser un cours de couture pour un anniversaire. Quelles dates pouvez-vous proposer et quel est le tarif pour le groupe ?')
  const href = contact.whatsapp
    ? `${getWorkshopContact(contact).href}?text=${message}`
    : `${getEmailHref(contact.email, 'Anniversaire à l’atelier de couture')}&body=${message}`
  const Icon = contact.whatsapp ? MessageCircle : Mail
  return <section className={styles.contact}>
    <h2>Une date en tête&nbsp;?</h2>
    <p>Indiquez-nous la date souhaitée et le nombre de participants. Nous conviendrons ensemble de la date et du tarif avant de confirmer le cours.</p>
    <a className={styles.request} href={href}>
      <Icon aria-hidden="true" size={19} />
      <span>Demander les disponibilités<span className="sr-only">{contact.whatsapp ? ' sur WhatsApp' : ' par e-mail'}</span></span>
    </a>
  </section>
}

export default function Anniversaire() {
  return <article className={styles.page}>
    <header className={styles.carte} data-relief="carte">
      <div className={styles.invitation}>
        <div className={styles.papier} aria-hidden="true">
          <span className={styles.prisme} data-reflet="" />
          <span className={styles.paillettes} />
        </div>
        <div className={styles.title}>
          <p>Cours de couture privé</p>
          <h1>Un anniversaire <em>entre amis</em></h1>
        </div>
        <div className={styles.drawing}><GateauCouture /></div>
        <p className={styles.intro}>Envie de fêter votre anniversaire à l’atelier ou d’offrir ce cours en cadeau&nbsp;? Les <strong>{site.groupCapacity} places</strong> sont réservées à votre groupe, personne fêtée comprise.</p>
      </div>
      <Inclinaison reflet />
    </header>

    <div className={styles.moments}>
      <section>
        <h2>À vos machines</h2>
        <p>L’animatrice vous montre comment guider le tissu et assembler les pièces. Elle passe d’une machine à l’autre pour accompagner chacun à son rythme.</p>
      </section>
      <section>
        <h2>Le temps d’un vœu</h2>
        <p>En cours de séance, on arrête les machines pour souffler les bougies entre amis, dans un espace fermé, rien que pour vous.</p>
      </section>
    </div>

    <p className={styles.note}>Vous réservez un cours animé par le Studio. L’atelier ne se loue pas comme salle de fête.</p>
    <DemandeAnniversaire />
    <Link href="/ateliers#anniversaire" className={styles.back}>Retour aux ateliers</Link>
  </article>
}
