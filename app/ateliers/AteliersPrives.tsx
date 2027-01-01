import { CintreFleuri, Corset, Djellaba, Kimono, Training } from './MotifsPrives'
import styles from './AteliersPrives.module.css'

const projets = [
  { id: 'kimono', nom: 'Kimono', dessin: Kimono,
    detail: 'Une manche qui flotte, une ceinture que l’on noue. Le kimono prend forme autour de vous.' },
  { id: 'training', nom: 'Training large stylisé', dessin: Training,
    detail: 'Une coupe ample, une taille souple. Le tissu accompagne chacun de vos pas.' },
  { id: 'djellaba', nom: 'Djellaba', dessin: Djellaba,
    detail: 'De la pointe de la capuche au bas de la djellaba, une longue ligne de tissu se dessine.' },
  { id: 'corset', nom: 'Corset', dessin: Corset,
    detail: 'Les pièces du corset se rejoignent, couture après couture, pour épouser la taille.' },
] as const

export default function AteliersPrives() {
  return <section id="prive" aria-labelledby="titre-prive" className={styles.private}>
    <header className={styles.intro}>
      <CintreFleuri />
      <h2 id="titre-prive">Ateliers <em>privés</em></h2>
      <p>Quel modèle aimeriez-vous coudre, en solo ou avec les personnes de votre choix ?</p>
    </header>
    <div className={styles.display}>
      <fieldset className={styles.glass}>
        <legend className="sr-only">Choisir un projet de confection</legend>
        {projets.map(({ id, nom, dessin: Dessin, detail }, index) =>
          <div className={styles.project} key={id}>
            <label className={styles.cell}>
              <input type="radio" name="projet-prive" value={id} defaultChecked={index === 0}
                aria-describedby={'detail-' + id} />
              <Dessin />
              <span>{nom}</span>
            </label>
            <p className={styles.detail} id={'detail-' + id}>{detail}</p>
          </div>
        )}
        {[0, 1].map(key => <div key={key} className={styles.soon}>
          <CintreFleuri />
          <span>À venir</span>
        </div>)}
      </fieldset>
      <p className={styles.status}>Réservations à venir</p>
      <p className={styles.dates}>Vous pourrez choisir parmi les créneaux proposés par le Studio.</p>
    </div>
  </section>
}
