import Link from 'next/link'
import InteretAtelier from '../InteretAtelier'
import Inclinaison from '@/components/motion/Inclinaison'
import { site } from '@/data/site'
import { pageMetadata } from '@/lib/page-metadata'
import GateauCouture from './GateauCouture'
import styles from './Anniversaire.module.css'

export const metadata = pageMetadata({
  path: '/ateliers/anniversaire',
  title: 'Anniversaire entre amis · Cours de couture privé à Liège',
  description: `Un cours de couture en préparation pour fêter un anniversaire entre amis à Liège. Les ${site.groupCapacity} places seront réservées à votre groupe.`,
  image: { src: '/atelier/table-creative.webp', alt: 'Un moment de création autour de la table de couture du Studio' },
})

export default function Anniversaire() {
  return <article className={styles.page}>
    <header className={styles.carte} data-relief="carte">
      <div className={styles.invitation}>
        <div className={styles.papier} aria-hidden="true">
          <span className={styles.prisme} data-reflet="" />
          <span className={styles.paillettes} />
        </div>
        <div className={styles.title}>
          <p>Cours de couture privé</p>
          <h1>Un anniversaire <em>entre amis</em></h1>
        </div>
        <div className={styles.drawing}><GateauCouture /></div>
        <p className={styles.intro}>Envie de fêter votre anniversaire à l’atelier ou d’offrir ce cours en cadeau&nbsp;? Les <strong>{site.groupCapacity} places</strong> seront réservées à votre groupe, personne fêtée comprise.</p>
      </div>
      <Inclinaison reflet />
    </header>

    <div className={styles.moments}>
      <section>
        <h2>À vos machines</h2>
        <p>L’animatrice vous montre comment guider le tissu et assembler les pièces. Elle passe d’une machine à l’autre pour accompagner chacun à son rythme.</p>
      </section>
      <section>
        <h2>Le temps d’un vœu</h2>
        <p>En cours de séance, on arrête les machines pour souffler les bougies entre amis, dans un espace fermé, rien que pour vous.</p>
      </section>
    </div>

    <p className={styles.note}>Le Studio anime le cours du début à la fin. L’atelier ne se loue pas comme salle de fête.</p>
    <section className={styles.interest}>
      <h2>Cet atelier vous tente&nbsp;?</h2>
      <InteretAtelier projet="anniversaire" />
    </section>
    <Link href="/ateliers#anniversaire" className={styles.back}>Retour aux ateliers</Link>
  </article>
}
