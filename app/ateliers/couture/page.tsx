import Link from 'next/link'
import Machine from '@/components/atelier/Machine'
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
      <header className={styles.story} data-playing="">
        <div>
          <h1>Cours de couture <em>à Seraing</em></h1>
          <p className={styles.intro}>D’abord, on guide le tissu du bout des doigts. Puis on retourne les deux pièces assemblées, et la pochette prend forme.</p>
        </div>
        <Machine />
      </header>
      <h2>Choisir son groupe</h2>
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
      <section className={styles.begin}>
        <h2>Pour la première séance</h2>
        <p>Vous n’avez jamais utilisé de machine ? On commence par enfiler le fil et faire quelques essais sur une chute. Chaque projet avance à votre rythme.</p>
        <p>Avant d’acheter quoi que ce soit, consultez notre <Link href="/blog/materiel">guide du matériel de couture</Link>. Pour une séance à deux avec votre enfant, demandez un atelier privé.</p>
      </section>
    </div>
  </section>
}
