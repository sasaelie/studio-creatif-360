import Container from './ui/Container'
import styles from './Hero.module.css'
import { getWorkshopContact, site } from '@/data/site'
import { getPublicContact } from '@/lib/contact-store'

export default async function Hero() {
  const workshopContact = getWorkshopContact(await getPublicContact())
  return (
    <section className={styles.section}>
      <Container narrow>
        <div className={styles.content}>
          <h1 className={styles.title}>
            <span className={styles.kicker}>Cours de couture pour débutants à Seraing</span>
            <span>De l’imagination</span>
            <em>à la création.</em>
          </h1>
          <dl className={styles.fees} aria-label="Tarifs des cours en atelier">
            <div><dt>Enfants</dt><dd>{site.workshopFee.child} € <span>/ séance</span></dd></div>
            <div><dt>Adultes</dt><dd>{site.workshopFee.adult} € <span>/ séance</span></dd></div>
          </dl>
          <p className={styles.description}>Près de Liège, en petits groupes de {site.groupCapacity} personnes maximum.</p>
          <div className={styles.actions}>
            <a href="#programme" className="button-primary">Réserver un atelier <span aria-hidden="true">↓</span></a>
            <a href={workshopContact.href} className={styles.question}>{workshopContact.label}</a>
          </div>
        </div>
      </Container>
    </section>
  )
}
