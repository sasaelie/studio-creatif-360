import Link from 'next/link'
import Machine from '@/components/atelier/Machine'
import { firstSewingLesson, site } from '@/data/site'
import { pageMetadata } from '@/lib/page-metadata'
import styles from '../Ateliers.module.css'

export const metadata = pageMetadata({
  path: '/ateliers/couture',
  title: 'Cours de couture pour débutants · Programme et réservation',
  description: `Cours de couture pour débutants près de Liège. Enfants ${site.workshopFee.child} € et adultes ${site.workshopFee.adult} € par séance. Tout le matériel est fourni au premier cours, machine comprise.`,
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
          <h1>Cours de <em>couture</em></h1>
          <p className={styles.intro}>D’abord, on guide le tissu du bout des doigts. Puis on retourne les deux pièces assemblées, et la pochette prend forme.</p>
        </div>
        <Machine />
      </header>
      <h2>Au programme</h2>
      <ol className={styles.steps}>
        <li>Enfiler la machine et essayer quelques points sur une chute.</li>
        <li>Prendre les mesures de votre projet et couper le tissu.</li>
        <li>Épingler les pièces, les assembler et soigner les finitions.</li>
      </ol>
      <p>Vous avancez à votre rythme. Un projet peut se poursuivre sur plusieurs séances.</p>
      <h2 className={styles.groups}>Tarifs des cours pour débutants</h2>
      <p>Les enfants et les adultes ont chacun leur séance, en groupe de {site.groupCapacity} personnes maximum.</p>
      <dl className={styles.prices} aria-label="Débutants, durée et tarif par séance">
        {groups.map(({ audience, label }) => <div key={audience}>
          <dt>{label}</dt>
          <dd>{site.workshopHours[audience]} h</dd>
          <dd>{site.workshopFee[audience]} €</dd>
        </div>)}
      </dl>
      <p>Pour les autres cours, le tarif figure sur la fiche de chaque atelier.</p>
      <div className={styles.actions}>
        <Link href="/reservation" className={styles.action}>Réserver une séance</Link>
        <Link href="/ateliers/prives" className={styles.action}>Découvrir les ateliers privés</Link>
      </div>
      <section className={styles.begin}>
        <h2>Pour la première séance</h2>
        <p>{firstSewingLesson}</p>
        <p>Envie de continuer chez vous ? Consultez notre <Link href="/blog/materiel">guide pour débuter</Link>.</p>
      </section>
    </div>
  </section>
}
