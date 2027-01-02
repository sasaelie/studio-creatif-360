import Image from 'next/image'
import Link from 'next/link'
import { projets } from '@/data/ateliers-prives'
import Inclinaison from '@/components/motion/Inclinaison'
import ReliefVetements from './ReliefVetements'
import styles from './AteliersPrives.module.css'

export default function AteliersPrives() {
  return <ReliefVetements>
    <div className={styles.heading}>
      <h1 id="titre-projets" tabIndex={-1}>Ateliers privés</h1>
      <Inclinaison cibles="[data-silhouette]" />
    </div>
    {projets.map(({ magazine, titre: [debut, suite], legende, images }, index) =>
      <Link key={magazine} href={magazine} className={styles.project}
        aria-labelledby={`titre-piece-${index} legende-piece-${index}`}>
        <div className={styles.piece} data-silhouette="">
          {images.map(image => image &&
            <Image key={image.src} {...image} priority={index === 0}
              loading={index < 3 ? 'eager' : 'lazy'} unoptimized />
          )}
        </div>
        <div className={styles.caption}>
          <h2 id={`titre-piece-${index}`}>{debut}{suite && <> <span>{suite}</span></>}</h2>
          <p id={`legende-piece-${index}`}>{legende}</p>
        </div>
      </Link>
    )}
  </ReliefVetements>
}
