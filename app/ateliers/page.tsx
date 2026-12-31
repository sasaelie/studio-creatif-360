import Link from 'next/link'
import { BookOpen, CalendarDays } from 'lucide-react'
import Machine from '@/components/atelier/Machine'
import DessinFlocage from './DessinFlocage'
import { getEmailHref, getWorkshopContact, site } from '@/data/site'
import { getPublicContact } from '@/lib/contact-store'
import { pageMetadata } from '@/lib/page-metadata'
import styles from './Ateliers.module.css'

export const dynamic = 'force-dynamic'

export const metadata = pageMetadata({
  path: '/ateliers',
  title: 'Nos ateliers à Liège · Couture, dessin et flocage',
  description: 'Découvrez nos cours de couture, choisissez votre groupe et réservez une séance. Un atelier mêlant dessin et flocage se prépare au Studio.',
  image: { src: '/atelier/table-creative.webp', alt: 'Une fleur prend forme sur le papier et le tissu à l’atelier' },
})

const requests = [
  {
    id: 'prive',
    title: 'Cours particuliers et ateliers privés',
    description: 'Envie de coudre à deux avec votre enfant ? Dites-nous ce que vous aimeriez créer, le nombre de participants et vos disponibilités.',
    subject: 'Cours particulier ou atelier privé',
    message: 'Bonjour, j’aimerais organiser un atelier privé. Pourriez-vous me renseigner sur les dates et les tarifs ?',
    action: 'Demander un atelier privé',
  },
  {
    id: 'anniversaire',
    title: 'Anniversaires en groupe',
    description: 'Pour souffler les bougies autour d’une création commune, indiquez-nous la date souhaitée, l’âge et le nombre de participants.',
    subject: 'Anniversaire créatif en groupe',
    message: 'Bonjour, j’aimerais organiser un anniversaire en groupe. Pourriez-vous me renseigner sur les dates et les tarifs ?',
    action: 'Préparer un anniversaire',
  },
] as const

function requestHref(contact: Parameters<typeof getWorkshopContact>[0], request: typeof requests[number]) {
  const message = encodeURIComponent(request.message)
  return contact.whatsapp
    ? `${getWorkshopContact(contact).href}?text=${message}`
    : `${getEmailHref(contact.email, request.subject)}&body=${message}`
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
            <span className={styles.price} id="prix-couture">Dès {firstPrice} € la séance</span>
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
        {requests.map(request => <section key={request.id} id={request.id}>
          <h2>{request.title}</h2>
          <p>{request.description}</p>
          <a className={styles.action} href={requestHref(contact, request)}>{request.action}</a>
        </section>)}
      </div>
      <p className={styles.notice}>Nous convenons ensemble de la date et du tarif avant de confirmer votre réservation.</p>
      <Link href="/#activites" className={styles.back}>Retour au Studio</Link>
    </div>
  </section>
}
