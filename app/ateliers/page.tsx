import Link from 'next/link'
import Machine from '@/components/atelier/Machine'
import { site } from '@/data/site'
import { pageMetadata } from '@/lib/page-metadata'
import styles from './Ateliers.module.css'

export const metadata = pageMetadata({
  path: '/ateliers',
  title: 'Ateliers créatifs à Seraing, près de Liège',
  description: 'Découvrez nos cours de couture pour débutants à Seraing, les groupes enfants et adultes et les ateliers de dessin et de flocage en préparation.',
  image: { src: '/atelier/table-creative.webp', alt: 'Une fleur prend forme sur le papier et le tissu à l’atelier' },
})

const upcoming = [
  { name: 'Dessin', scene: 'dessin', text: 'Observer les courbes d’une fleur, en tracer les contours et inventer ses couleurs.' },
  { name: 'Flocage', scene: 'flocage', text: 'Découper un motif, le poser sur un T-shirt et soulever la feuille pour le découvrir sur le coton.' },
]

export default function WorkshopsPage() {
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
    </div>
  </section>
}
