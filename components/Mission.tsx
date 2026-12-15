import Link from 'next/link'
import { about } from '@/data/about'
import Container from './ui/Container'
import Illustration from './ui/Illustration'
import styles from './Mission.module.css'

export default function Mission() {
  return (
    <section id="mission" aria-labelledby="titre-mission" className={styles.section}>
      <Container narrow>
        <article className={styles.story}>
          <div className={styles.copy}>
            <h2 id="titre-mission" className={styles.title}>Une chute de tissu pour se lancer</h2>
            <p>
              Vous hésitez à appuyer sur la pédale ? Prenez une chute de coton et tracez une ligne
              à la craie. Piquez doucement en suivant le trait. Si la couture dévie, tracez une
              deuxième ligne juste à côté et réessayez. Cette chute est là pour ça.
            </p>
            <p>
              Autour de la table, on peut montrer son essai, échanger une astuce et recommencer
              ensemble. {about.teacher.name} vous accompagne jusqu’à ce que le geste devienne familier.
            </p>
            <Link href="/notre-mission" className={styles.teacherLink}>
              Découvrir le parcours d’Alyssia <span aria-hidden="true">→</span>
            </Link>
          </div>
          <div className={styles.fiches}>
            <figure className={styles.fiche}>
              <Illustration
                src="/mission-image.jpg"
                alt="Fiche du studio sur les premiers essais à la machine Jack et les fils qui s’emmêlent."
                sizes="(min-width: 768px) 220px, (min-width: 480px) 200px, 43vw"
              />
              <figcaption>Les premiers points à la machine.</figcaption>
            </figure>
            <figure className={styles.fiche}>
              <Illustration
                src="/cours-patron.jpg"
                alt="Fiche du studio illustrant les repères d’un patron posé sur du tissu rose."
                sizes="(min-width: 768px) 220px, (min-width: 480px) 200px, 43vw"
              />
              <figcaption>Du patron aux premières pièces de tissu.</figcaption>
            </figure>
          </div>
        </article>
      </Container>
    </section>
  )
}
