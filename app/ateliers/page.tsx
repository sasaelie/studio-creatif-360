import Link from 'next/link'
import Machine from '@/components/atelier/Machine'
import { getEmailHref, getWorkshopContact, site } from '@/data/site'
import { getPublicContact } from '@/lib/contact-store'
import { pageMetadata } from '@/lib/page-metadata'
import styles from './Ateliers.module.css'

export const dynamic = 'force-dynamic'

export const metadata = pageMetadata({
  path: '/ateliers',
  title: 'Ateliers créatifs à Seraing, près de Liège',
  description: 'À Seraing, découvrez les cours de couture pour enfants et adultes, les ateliers privés et les anniversaires créatifs. Dessin et flocage en préparation.',
  image: { src: '/atelier/table-creative.webp', alt: 'Une fleur prend forme sur le papier et le tissu à l’atelier' },
})

const upcoming = [
  { name: 'Dessin', scene: 'dessin', text: 'Observer les courbes d’une fleur, en tracer les contours et inventer ses couleurs.' },
  { name: 'Flocage', scene: 'flocage', text: 'Découper un motif, le poser sur un T-shirt et soulever la feuille pour le découvrir sur le coton.' },
]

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
    <div className={styles.sheet}>
      <Link href="/#activites" className={styles.back}>Retour au Studio</Link>
      <h1>Nos ateliers <em>à Seraing</em></h1>
      <p className={styles.intro}>Une pochette cousue pour soi, une fleur à dessiner puis à porter… À deux pas de Liège, notre histoire commence avec la couture.</p>
      <ul className={styles.catalog}>
        <li>
          <Link href="/ateliers/couture" className={styles.offer} aria-labelledby="titre-couture" aria-describedby="prix-couture" data-playing="">
            <div>
              <h2 id="titre-couture">Cours de couture</h2>
              <p>Votre première fois à la machine ? On vous guide du choix du tissu au dernier point. Un groupe pour les enfants, un autre pour les adultes.</p>
              <span id="prix-couture">Dès {firstPrice} € la séance</span>
            </div>
            <Machine />
          </Link>
        </li>
        {upcoming.map(({ name, scene, text }) => <li className={styles.upcoming} key={name}>
          <div className={styles.scene} data-motif={scene} aria-hidden="true" />
          <h2>{name}</h2>
          <span>En préparation</span>
          <p>{text}</p>
        </li>)}
      </ul>
      <div className={styles.requests}>
        {requests.map(request => <section key={request.id} id={request.id}>
          <h2>{request.title}</h2>
          <p>{request.description}</p>
          <a className={styles.action} href={requestHref(contact, request)}>{request.action}</a>
        </section>)}
      </div>
      <p className={styles.notice}>Nous convenons ensemble de la date et du tarif avant de confirmer votre réservation.</p>
    </div>
  </section>
}
