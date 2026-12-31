import Seances from './reservation/Seances'
import Container from './ui/Container'
import styles from './Programs.module.css'

export default function Programs({ compact = false }: { compact?: boolean }) {
  return (
    <section id="programme" aria-labelledby="titre-reservation" className={styles.section} data-compact={compact || undefined}>
      <Container narrow>
        <div className={styles.heading}>
          <h2 id="titre-reservation">Les prochains <em>ateliers</em></h2>
        </div>
        <Seances compact={compact} />
      </Container>
    </section>
  )
}
