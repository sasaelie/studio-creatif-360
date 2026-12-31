'use client'

import Link from 'next/link'
import { useRef } from 'react'
import { useFiligrane } from './useFiligrane'
import buttons from '../ui/ActionLink.module.css'
import styles from './Recit.module.css'

const histoire = [
  {
    atelier: 'Dessin',
    debut: 'Dans un carnet,', fin: 'une petite fleur.',
    texte: 'Un enfant trace un rond. Sa voisine ajoute un pétale, puis lui passe le crayon. À eux deux, ils en dessinent cinq.',
  },
  {
    atelier: 'Tufting',
    debut: 'Et si on marchait', fin: 'sur les pétales ?',
    texte: 'Avec le tufting, on pique des brins de laine dans une toile tendue. La fleur du carnet devient un tapis tout doux pour les pieds nus.',
  },
  {
    atelier: 'Flocage',
    debut: 'Sur un T-shirt,', fin: 'un bout de printemps.',
    texte: 'On découpe la fleur dans un film de flocage. Un coup de presse à chaud et le dessin part en balade sur un T-shirt.',
  },
] as const

export default function Recit() {
  const cadre = useRef<HTMLElement>(null)
  useFiligrane(cadre)
  return <section ref={cadre} id="au-fil" className={styles.recit} aria-label="Une fleur, trois ateliers en projet">
    <div className={styles.fond} aria-hidden="true">
      {histoire.map(({ debut }, index) =>
        <div className={styles.dessin} data-scene={index} key={debut} />
      )}
    </div>
    <div className={styles.chapitres}>
      {histoire.map(({ atelier, debut, fin, texte }, index) =>
        <article className={styles.chapitre} data-etape={index} key={debut}>
          <div className={styles.page}>
            <span className={styles.repere}>{atelier} · en projet</span>
            <h2>{debut}{' '}<em>{fin}</em></h2>
            <p>{texte}</p>
          </div>
        </article>
      )}
    </div>
  </section>
}

export function Rencontres() {
  return <section id="mission" className={styles.ensemble} aria-labelledby="titre-mission">
    <div className={styles.groupe} aria-hidden="true" />
    <article>
      <h2 id="titre-mission">Autour de <em>la même table.</em></h2>
      <p>Dans la famille d’Assia, on coud depuis trois générations. Ce qu’elle a voulu garder de cette histoire, c’est la place à côté de soi, pour quelqu’un qui apprend.</p>
      <p>À Seraing, notre ASBL réunit petits et grands autour des activités manuelles. Aujourd’hui, on se passe le fil. Demain, ce sera peut-être un crayon.</p>
      <Link href="/notre-mission" className={buttons.action}>Découvrir l’ASBL et Assia</Link>
    </article>
  </section>
}
