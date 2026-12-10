import BookingWidget from './reservation/BookingWidget'
import { getPublicContact } from '@/lib/contact-store'
import Container from './ui/Container'
import styles from './Programs.module.css'

export default async function Programs() {
  const { email } = await getPublicContact()
  return (
    <section id="programme" aria-labelledby="titre-reservation" className={styles.section}>
      <Container narrow>
        <div className={styles.heading}>
          <h2 id="titre-reservation">Choisissez votre séance</h2>
          <p>Les dates et les places disponibles s’affichent lorsque vous sélectionnez un atelier.</p>
        </div>
        <BookingWidget email={email} />
      </Container>
    </section>
  )
}
