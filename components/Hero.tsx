import { CalendarDays, Mail, MessageCircle } from 'lucide-react'
import styles from './Hero.module.css'
import { getWorkshopContact, site } from '@/data/site'
import { getPublicContact } from '@/lib/contact-store'

export default async function Hero() {
  const workshopContact = getWorkshopContact(await getPublicContact())
  return (
    <section className={styles.section}>
      <p className={styles.kicker}>Débutants <span>·</span> Près de Liège</p>
      <h1 className={styles.title}>
        <span>Cours de couture</span> <em>à Seraing.</em>
      </h1>
      <p className={styles.description}>
        Apprenez à votre rythme avec Alyssia, par groupes de {site.groupCapacity} personnes maximum.
      </p>
      <div className={styles.details}>
        <p className={styles.label} id="tarifs">Tarifs par séance</p>
        <dl aria-labelledby="tarifs" className={styles.fees}>
          <div>
            <dt>Enfants</dt>
            <dd>{site.workshopHours.child} h</dd>
            <dd>{site.workshopFee.child} €</dd>
          </div>
          <div>
            <dt>Adultes</dt>
            <dd>{site.workshopHours.adult} h</dd>
            <dd>{site.workshopFee.adult} €</dd>
          </div>
        </dl>
        <div className={styles.actions}>
          <a href="#programme" className={styles.action}>
            <CalendarDays size={18} aria-hidden="true" />
            Voir les séances
          </a>
          <a href={workshopContact.href} aria-label={workshopContact.label} className={styles.action}>
            {workshopContact.href.startsWith('mailto:') ? <Mail size={18} aria-hidden="true" /> : <MessageCircle size={18} aria-hidden="true" />}
            Poser une question
          </a>
        </div>
      </div>
    </section>
  )
}
