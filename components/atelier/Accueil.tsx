import Image from 'next/image'
import Salut from './Salut'
import styles from './Accueil.module.css'

function TableCreative() {
  return <div className={styles.scene} data-table="">
    <svg className={styles.flower} data-fleur-depart="" viewBox="-23 -23 46 46" aria-hidden="true">
      <g id="motif-studio">
        <path d="M0 -7C-12 -26 12 -27 5 -8C22 -20 27 4 9 2C26 14 4 27 2 10C-6 28 -23 10 -8 4C-28 1 -14 -19 0 -7Z" stroke="#833455" strokeWidth="1.25" fill="#f3a5bf"/>
        <circle cx="1" cy="1" r="5" fill="#ffda85"/>
      </g>
    </svg>
    <svg className={styles.confetti} viewBox="0 0 600 400" fill="none" aria-hidden="true">
      <path d="M382 79l25-13-1 28z" fill="#b9ddcf" stroke="#b9ddcf" strokeLinejoin="round" strokeWidth="5" />
      <circle cx="575" cy="59" r="7" fill="#edc9d4" />
      <path d="M160 91l2-13m11 18 10-10m-37 5-7-11" stroke="#c06884" strokeLinecap="round" strokeWidth="3" />
    </svg>
    <Image priority unoptimized src="/atelier/table-creative.webp" alt="Autour de la mascotte au pull fuchsia, une enfant dessine une fleur et une adulte montre la même fleur cousue sur du tissu." width={1536} height={1024} />
    <Salut />
    <svg className={styles.thread} viewBox="0 0 600 80" fill="none" aria-hidden="true">
      <path pathLength="1" d="M364 0C362 17 314 18 329 35C343 51 441 32 465 15C478 5 454 1 454 17C453 36 515 42 580 20S661 14 694 18" stroke="currentColor" strokeLinecap="round" strokeWidth="1.5" />
    </svg>
  </div>
}

export default function Accueil() {
  return <div className={styles.entry}>
    <section className={styles.hero} aria-labelledby="titre-accueil">
      <h1 className={styles.headline} id="titre-accueil">
        <span className={styles.location}>Ateliers créatifs près de Liège</span>{' '}
        <span>De main en main,</span>{' '}
        <em>une idée fleurit.</em>
      </h1>
      <TableCreative />
      <div className={styles.info}>
        <p>À Seraing, la couture ouvre le bal. Le <a href="#dessin">dessin</a> et le <a href="#flocage">flocage</a> se préparent à l’atelier.</p>
      </div>
    </section>
  </div>
}
