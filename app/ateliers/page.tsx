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

const upcoming = ['Dessin', 'Flocage']

export default function WorkshopsPage() {
  const firstPrice = Math.min(site.workshopFee.child, site.workshopFee.adult)
  return <section className={styles.page}>
    <div className={styles.sheet}>
      <Link href="/#activites" className={styles.back}>Retour au Studio</Link>
      <h1>Nos ateliers <em>à Seraing</em></h1>
      <p className={styles.intro}>Tout près de Liège, une idée griffonnée sur un coin de table peut devenir votre première pochette.</p>
      <ul className={styles.catalog}>
        <li>
          <Link href="/ateliers/couture" className={styles.offer} aria-labelledby="titre-couture" aria-describedby="prix-couture">
            <div>
              <h2 id="titre-couture">Cours de couture</h2>
              <p>Un groupe pour les enfants, un autre pour les adultes. On peut commencer de zéro.</p>
              <span id="prix-couture">Dès {firstPrice} € la séance</span>
            </div>
            <Machine />
          </Link>
        </li>
        {upcoming.map(name => <li className={styles.upcoming} key={name}>
          <h2>{name}</h2><span>En préparation</span>
        </li>)}
      </ul>
    </div>
  </section>
}
