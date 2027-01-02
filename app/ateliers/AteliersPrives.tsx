import Link from 'next/link'
import { projets } from '@/data/ateliers-prives'
import { CintreFleuri, Djellaba, Kimono, Training } from './MotifsPrives'
import styles from './AteliersPrives.module.css'

const dessins = { kimono: Kimono, training: Training, djellaba: Djellaba }

export default function AteliersPrives() {
  return <div className={styles.display}>
    <fieldset className={styles.glass}>
      <legend className="sr-only">Découvrir un modèle de couture</legend>
      {projets.map(({ id, nom, detail, magazine }, index) => {
        const Dessin = dessins[id]
        return <div className={styles.project} key={id}>
          <label className={styles.cell}>
            <input type="radio" name="projet-prive" value={id} defaultChecked={index === 0}
              aria-labelledby={'nom-' + id} aria-describedby={'statut-' + id + ' detail-' + id} />
            <Dessin />
            <span id={'nom-' + id}>{nom}</span>
            <span id={'statut-' + id} className={styles.status}>À venir</span>
          </label>
          <p className={styles.detail} id={'detail-' + id}>
            {detail}
            {magazine && <Link className={styles.magazine} href={magazine}>Feuilleter le magazine</Link>}
          </p>
        </div>
      })}
      {Array.from({ length: 6 - projets.length }, (_, key) => <div key={key} className={styles.soon}>
        <CintreFleuri />
        <span className={styles.status}>À venir</span>
      </div>)}
    </fieldset>
  </div>
}
