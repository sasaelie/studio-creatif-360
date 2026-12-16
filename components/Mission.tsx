import Link from 'next/link'
import { about } from '@/data/about'
import Container from './ui/Container'
import styles from './Mission.module.css'

export default function Mission() {
  return (
    <section id="mission" aria-labelledby="titre-mission" className={styles.section}>
      <div className={styles.satin} data-parallax="story" aria-hidden="true" />
      <Container narrow>
        <article className={styles.story}>
          <h2 id="titre-mission" className={styles.title}>De l’imagination <em>à la création.</em></h2>
          <div className={styles.copy}>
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
              Découvrir le parcours d’Alyssia
            </Link>
          </div>
        </article>
      </Container>
    </section>
  )
}
