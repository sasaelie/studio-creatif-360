import Image from 'next/image'
import Link from 'next/link'
import { projets } from '@/data/ateliers-prives'
import styles from './AteliersPrives.module.css'

export default function AteliersPrives() {
  return <section className={styles.collection} aria-labelledby="titre-projets">
    <h1 id="titre-projets" tabIndex={-1}>Ateliers privés</h1>
    {projets.map(({ magazine, titre: [debut, suite], legende, images }, index) =>
      <Link key={magazine} href={magazine} className={styles.project}
        aria-labelledby={`titre-piece-${index} legende-piece-${index}`}>
        <div className={styles.piece}>
          {images.map(image => image &&
            <Image key={image.src} {...image} priority={index === 0} unoptimized />
          )}
        </div>
        <div className={styles.caption}>
          <h2 id={`titre-piece-${index}`}>{debut}{suite && <> <span>{suite}</span></>}</h2>
          <p id={`legende-piece-${index}`}>{legende}</p>
        </div>
      </Link>
    )}
  </section>
}
