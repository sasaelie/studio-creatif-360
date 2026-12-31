'use client'

import Link from 'next/link'
import { useRef } from 'react'
import { useFiligrane } from './useFiligrane'
import buttons from '../ui/ActionLink.module.css'
import styles from './Recit.module.css'

const histoire = [
  {
    atelier: 'Dessin', id: 'dessin',
    pratique: 'Un crayon suffit pour commencer. On observe un objet, on suit son contour et on choisit les couleurs.',
    debut: 'Dans un carnet,', fin: 'une petite fleur.',
    texte: 'Un enfant trace un rond. Sa voisine ajoute un pétale, puis lui passe le crayon. À eux deux, ils en dessinent cinq.',
  },
  {
    atelier: 'Tufting', id: 'tufting',
    pratique: 'Avec le tufting, on dessine dans une toile tendue en y piquant des fils de laine.',
    debut: 'Et si on marchait', fin: 'sur les pétales ?',
    texte: 'La fleur du carnet s’échappe de la page. Brin après brin, elle prend du relief et devient un tapis tout doux pour les pieds nus.',
  },
  {
    atelier: 'Flocage', id: 'flocage',
    pratique: 'Avant de presser, on choisit la couleur du film et on décolle soigneusement le surplus autour de chaque pétale.',
    debut: 'Sur un T-shirt,', fin: 'un bout de printemps.',
    texte: 'On découpe la fleur dans un film de flocage. Un coup de presse à chaud et le dessin part en balade sur un T-shirt.',
  },
] as const

export default function Recit() {
  const cadre = useRef<HTMLElement>(null)
  useFiligrane(cadre)
  return <section ref={cadre} id="au-fil" className={styles.recit} aria-label="Une fleur, trois ateliers en projet">
    <div className={styles.chapitres}>
      {histoire.map(({ atelier, debut, fin, texte, id, pratique }, index) =>
        <section id={id} aria-labelledby={'titre-' + id} className={styles.chapitre} data-etape={index} key={id}>
          <div className={styles.dessin} data-scene={index} aria-hidden="true" />
          <div className={styles.page} data-scene-text="">
            <span className={styles.repere}>{atelier} · en projet</span>
            <h2 id={'titre-' + id}><span className="sr-only">{atelier} </span>{debut}{' '}<em>{fin}</em></h2>
            <p>{texte}</p>
            <p className={styles.geste}>{pratique}</p>
          </div>
        </section>
      )}
    </div>
  </section>
}

export function Rencontres() {
  const cadre = useRef<HTMLElement>(null)
  useFiligrane(cadre)
  return <section ref={cadre} id="mission" className={styles.ensemble} aria-labelledby="titre-mission">
    <div className={styles.dessin} data-scene="3" aria-hidden="true" />
    <article data-scene-text="">
      <span className={styles.repere}>L’histoire du Studio</span>
      <h2 id="titre-mission">Trois générations,<br /><em>un même fil.</em></h2>
      <p>Le fil de cette histoire passe entre les mains d’une grand-mère, de sa fille et de sa petite-fille. Toutes trois couturières.</p>
      <p>À l’atelier, on garde cette habitude de faire une place à côté de soi pour quelqu’un qui apprend.</p>
      <Link href="/notre-mission" className={buttons.action}>Découvrir l’ASBL</Link>
    </article>
  </section>
}
