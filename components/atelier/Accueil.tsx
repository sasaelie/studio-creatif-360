import Image from 'next/image'
import { CalendarDays, Mail, MessageCircle } from 'lucide-react'
import { getWorkshopContact, site } from '@/data/site'
import { getPublicContact } from '@/lib/contact-store'
import buttons from '../ui/ActionLink.module.css'
import styles from './Accueil.module.css'

function TableCreative() {
  return <div className={styles.scene}>
    <svg className={styles.confetti} viewBox="0 0 600 400" fill="none" aria-hidden="true">
      <circle cx="56" cy="87" r="11" fill="#d4d7ed" />
      <path d="M382 79l25-13-1 28z" fill="#b9ddcf" stroke="#b9ddcf" strokeLinejoin="round" strokeWidth="5" />
      <circle cx="575" cy="59" r="7" fill="#edc9d4" />
      <path d="M160 91l2-13m11 18 10-10m-37 5-7-11" stroke="#c06884" strokeLinecap="round" strokeWidth="3" />
    </svg>
    <Image priority unoptimized src="/atelier/table-creative.webp" alt="Autour de la mascotte au pull fuchsia, une enfant dessine une fleur et une adulte montre la même fleur cousue sur du tissu." width={1536} height={1024} />
    <svg className={styles.thread} viewBox="0 0 600 80" fill="none" aria-hidden="true">
      <path d="M364 0C362 17 314 18 329 35C343 51 441 32 465 15C478 5 454 1 454 17C453 36 515 42 580 20S661 14 694 18" stroke="currentColor" strokeLinecap="round" strokeWidth="1.5" />
    </svg>
  </div>
}

export default async function Accueil() {
  const contact = getWorkshopContact(await getPublicContact())
  const ContactIcon = contact.href.startsWith('mailto:') ? Mail : MessageCircle
  return <div className={styles.entry}>
    <section className={styles.hero} aria-labelledby="titre-accueil">
      <h1 className={styles.headline} id="titre-accueil">
        <span className={styles.location}>Ateliers créatifs à Seraing</span>{' '}
        <span>De main en main,</span>{' '}
        <em>une idée fleurit.</em>
      </h1>
      <TableCreative />
      <div className={styles.info}>
        <p>Du crayon à la laine, notre ASBL réunit petits et grands autour des arts manuels. Les <strong>cours de couture à Seraing</strong> accueillent les débutants par groupes de {site.groupCapacity} maximum.</p>
        <dl id="tarifs" className={styles.fees} aria-label="Tarifs habituels par séance">
          <div>
            <dt>Enfants</dt><dd>{site.workshopHours.child} h</dd><dd>{site.workshopFee.child} €</dd>
          </div>
          <div>
            <dt>Adultes</dt><dd>{site.workshopHours.adult} h</dd><dd>{site.workshopFee.adult} €</dd>
          </div>
        </dl>
        <div className={styles.actions}>
          <a href="#programme" className={buttons.action}>
            <CalendarDays size={18} aria-hidden="true" /> Voir les séances
          </a>
          <a href={contact.href} aria-label={contact.label} className={buttons.action}>
            <ContactIcon size={18} aria-hidden="true" /> Poser une question
          </a>
        </div>
      </div>
    </section>
    <nav id="activites" className={styles.follow} aria-label="Activités créatives">
      <svg viewBox="0 0 32 32" stroke="currentColor" strokeWidth="1.35" aria-hidden="true">
        <path fill="#f3ced9" d="M12 11 C7 -1 25 -2 20 11 C31 2 36 20 22 18 C35 26 17 35 16 22 C13 36 -2 25 10 18 C-4 20 1 4 12 11Z" />
        <circle cx="16" cy="16" r="3.7" fill="#ffdf9a" />
      </svg>
      <a href="#couture">Couture</a>
      <a href="#dessin">Dessin</a>
      <a href="#tufting">Tufting</a>
      <a href="#flocage">Flocage</a>
    </nav>
  </div>
}
