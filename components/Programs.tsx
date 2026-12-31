import Seances from './reservation/Seances'
import Container from './ui/Container'
import styles from './Programs.module.css'

export default function Programs() {
  return (
    <section id="programme" aria-labelledby="titre-reservation" className={styles.section}>
      <Container narrow>
        <div className={styles.heading}>
          <h2 id="titre-reservation">Les séances de couture <em>à Seraing</em></h2>
        </div>
        <Seances />
      </Container>
    </section>
  )
}
