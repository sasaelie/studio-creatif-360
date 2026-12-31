import Link from 'next/link'
import { site } from '@/data/site'
import { pageMetadata } from '@/lib/page-metadata'
import styles from '../Ateliers.module.css'

export const metadata = pageMetadata({
  path: '/ateliers/couture',
  title: 'Cours de couture pour débutants à Seraing',
  description: `Apprenez à coudre près de Liège dans un groupe de ${site.groupCapacity} personnes maximum. Enfants ${site.workshopFee.child} € et adultes ${site.workshopFee.adult} € par séance. Dates et cours privés.`,
})

const groups = [
  { audience: 'child', label: 'Enfants' },
  { audience: 'adult', label: 'Adultes' },
] as const

export default function SewingWorkshopPage() {
  return <section className={styles.page}>
    <div className={styles.sheet}>
      <Link href="/ateliers" className={styles.back}>Retour aux ateliers</Link>
      <h1>Cours de couture <em>à Seraing</em></h1>
      <p className={styles.intro}>Vous débutez ? On apprend à enfiler la machine, à guider le tissu et à assembler les pièces d’un premier projet.</p>
      <p>Les enfants et les adultes ont chacun leur séance, en groupe de {site.groupCapacity} personnes maximum.</p>
      <dl className={styles.prices} aria-label="Durée et tarif par séance">
        {groups.map(({ audience, label }) => <div key={audience}>
          <dt>{label}</dt>
          <dd>{site.workshopHours[audience]} h</dd>
          <dd>{site.workshopFee[audience]} €</dd>
        </div>)}
      </dl>
      <div className={styles.actions}>
        <Link href="/#programme" className={styles.action}>Voir les dates</Link>
        <Link href="/reservation#prive" className={styles.action}>Demander un atelier privé</Link>
      </div>
    </div>
  </section>
}
