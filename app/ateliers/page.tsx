import Link from 'next/link'
import { BookOpen, CalendarDays } from 'lucide-react'
import Machine from '@/components/atelier/Machine'
import { CintreFleuri } from './MotifsPrives'
import DessinFlocage from './DessinFlocage'
import { getEmailHref, getWorkshopContact, site } from '@/data/site'
import { getPublicContact } from '@/lib/contact-store'
import { pageMetadata } from '@/lib/page-metadata'
import styles from './Ateliers.module.css'

export const dynamic = 'force-dynamic'

export const metadata = pageMetadata({
  path: '/ateliers',
  title: 'Nos ateliers à Liège · Couture, dessin et flocage',
  description: 'Réservez un cours de couture en groupe à Liège et découvrez les projets de confection du Studio pour les futurs ateliers privés.',
  image: { src: '/atelier/table-creative.webp', alt: 'Une fleur prend forme sur le papier et le tissu à l’atelier' },
})

function birthdayHref(contact: Parameters<typeof getWorkshopContact>[0]) {
  const message = encodeURIComponent('Bonjour, j’aimerais organiser un anniversaire créatif. Pourriez-vous me renseigner sur les dates et les tarifs ?')
  return contact.whatsapp
    ? `${getWorkshopContact(contact).href}?text=${message}`
    : `${getEmailHref(contact.email, 'Anniversaire créatif')}&body=${message}`
}

export default async function WorkshopsPage() {
  const contact = await getPublicContact()
  const firstPrice = Math.min(site.workshopFee.child, site.workshopFee.adult)
  return <section className={styles.page}>
    <div className={styles.collection}>
      <header className={styles.heading}>
        <h1>Nos ateliers <em>à Liège</em></h1>
        <p>Une pochette pour vos petits secrets, une fleur à dessiner puis à porter sur le cœur.</p>
        <svg className={styles.thread} aria-hidden="true" viewBox="0 0 256 38" fill="none" strokeLinecap="round">
          <path stroke="#b96783" d="M2 23C44 2 70 34 95 21C111 13 103 3 98 11C93 19 108 26 119 20M138 18C155 8 166 20 179 22C211 28 228 7 254 14"/>
          <g transform="translate(128 19) rotate(-12) scale(.73)" stroke="#913954" strokeWidth="1.45">
            <path fill="#f3a5bf" d="M0 -7C-12 -26 12 -27 5 -8C22 -20 27 4 9 2C26 14 4 27 2 10C-6 28 -23 10 -8 4C-28 1 -14 -19 0 -7Z"/>
            <circle cx="1" cy="1" r="5" fill="#ffda85"/>
          </g>
        </svg>
      </header>
      <ul className={styles.catalog}>
        <li className={styles.offer} data-playing="">
          <div className={styles.presentation}>
            <h2 id="titre-couture">Cours de couture</h2>
            <p>Vos premiers points à la machine, dans un groupe pour enfants ou pour adultes.</p>
            <span className={styles.price} id="prix-couture">Débutants · dès {firstPrice} € la séance</span>
          </div>
          <Machine />
          <div className={styles.choices}>
            <Link href="/ateliers/couture" className={styles.program} aria-labelledby="programme-couture titre-couture" aria-describedby="prix-couture">
              <BookOpen size={18} aria-hidden="true" /><span id="programme-couture">Voir le programme</span>
            </Link>
            <Link href="/reservation" className={styles.book}>
              <CalendarDays size={18} aria-hidden="true" />Réserver une séance
            </Link>
          </div>
        </li>
        <DessinFlocage />
      </ul>
      <div className={styles.requests}>
        <section id="prive" aria-labelledby="titre-prive">
          <h2 id="titre-prive">Cours particuliers et ateliers privés</h2>
          <p>En solo ou avec vos proches, vous apprendrez à coudre un modèle du Studio, du premier coup de ciseaux au dernier point.</p>
          <Link className={styles.projects} href="/ateliers/prives"><CintreFleuri /> Découvrir les projets</Link>
        </section>
        <section id="anniversaire" aria-labelledby="titre-anniversaire">
          <h2 id="titre-anniversaire">Anniversaires en groupe</h2>
          <p>Pour souffler les bougies autour d’une création commune, indiquez-nous la date souhaitée, l’âge et le nombre de participants. Nous conviendrons ensemble de la date et du tarif.</p>
          <a className={styles.action} href={birthdayHref(contact)}>Préparer un anniversaire</a>
        </section>
      </div>
      <Link href="/#activites" className={styles.back}>Retour au Studio</Link>
    </div>
  </section>
}
