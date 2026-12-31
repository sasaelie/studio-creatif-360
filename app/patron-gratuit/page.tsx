import Link from 'next/link'
import { Download } from 'lucide-react'
import { pageMetadata } from '@/lib/page-metadata'
import styles from './Patron.module.css'

export const metadata = pageMetadata({
  path: '/patron-gratuit',
  title: 'Patron gratuit de chouchou en tissu à imprimer',
  description: 'Télécharge le patron du chouchou sur une feuille A4, sans inscription. Découvre comment le poser sur le pli du tissu et coudre ta bande de coton.',
  image: { src: '/blog-chouchou.jpg', alt: 'Chouchou en velours rouge' },
})

function PlanDeCoupe() {
  return <svg className={styles.diagram} viewBox="0 0 510 354" role="img"
    aria-label="Le petit côté du patron de 25 × 10 cm s’aligne sur le pli du coton. Coupe uniquement les trois autres côtés.">
    <defs>
      <pattern id="vichy" width="21" height="21" patternUnits="userSpaceOnUse">
        <rect width="21" height="21" fill="#fff1eb" />
        <path fill="#e17188" opacity=".34" d="M0 0H10.5V21H0Z" />
        <path fill="#e17188" opacity=".34" d="M0 0V10.5H21V0Z" />
      </pattern>
    </defs>
    <g fill="none" stroke="#433858" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round">
      <g transform="rotate(-5 255 170)">
        <path fill="#d89bad" d="M56 96Q57 81 72 81H465L470 277H65Q56 276 56 265Z" />
        <path fill="url(#vichy)" d="M56 95Q56 79 72 79H461V270Q410 262 358 270T256 269T147 271Q82 277 56 269Z" />
        <path fill="#fffdf7" d="M56 105H406V245H56Z" />
        <path stroke="#b65c7d" strokeDasharray="5 6" strokeWidth="1.5" d="M56 119H406M56 231H406" />
        <path stroke="#a5345c" strokeWidth="4" d="M56 105V245" />
        <path stroke="#a5345c" d="M58 132H78V218H58M65 128L58 132 65 136M65 214L58 218 65 222" />
        <path strokeWidth="1.5" d="M106 175H172M278 175H349M115 171L106 175 115 179M340 171L349 175 340 179" />
        <text x="225" y="185">25 cm</text>
        <text transform="translate(386 175) rotate(-90)">10 cm</text>
        <path d="M98 85L129 130M295 254L326 212" />
        <circle cx="98" cy="85" r="7" fill="#8cc7be" />
        <circle cx="295" cy="254" r="7" fill="#ffcc77" />
        <path stroke="#fff" d="M94 84L96 81M292 253L294 251" />
      </g>
      <g transform="translate(425 63) rotate(-12) scale(.86)">
        <circle r="38" stroke="#433858" strokeWidth="43" />
        <circle r="38" stroke="#ed92a9" strokeWidth="39" />
        {Array.from({ length: 10 }, (_, i) => <g key={i} transform={`rotate(${i * 36})`}>
          <path fill="#ed92a9" d="M28 -8Q14 -9 14 0T28 9M46 -15C69 -26 76 8 56 13Q46 15 34 8" />
          <path stroke="#b95077" d="M22 -3L30 -4M47 6Q53 10 59 6" />
          <path fill="#fff8ef" stroke="none" d="M37 -4Q32 -12 40 -12Q45 -11 42 -5Q53 -9 47 -1Q53 7 42 3Q41 13 36 4Q26 8 32 0Q27 -7 37 -4Z" />
          <circle cx="39" cy="-1" r="3" stroke="none" fill="#e9a43e" />
        </g>)}
      </g>
      <path d="M353 46L343 39M364 33L359 18M376 29L379 19" stroke="#b65c7d" strokeWidth="3" />
      <g transform="translate(391 296) rotate(9)">
        <path fill="#bfd1df" d="M41 -15L-105 19Q-76 25 0 8L44 -5Z" />
        <path fill="#e2edf2" d="M47 13L-109 -8Q-92 5 -10 8L44 24Z" />
        <path fill="#95cdbf" fillRule="evenodd" d="M25 -18C39 -54 102 -42 78 -12C68 0 36 5 25 -4ZM39 -14C49 -31 82 -31 69 -17C62 -9 45 -7 39 -14ZM30 10C63 -3 108 31 74 40C49 48 19 24 30 10ZM43 18C47 29 82 37 74 26C67 18 49 14 43 18Z" />
        <circle cx="-10" cy="2" r="5" fill="#ffcd73" />
      </g>
      <path stroke="#a5345c" strokeWidth="2.5" d="M72 318Q-5 303 44 205M31 210L45 203 48 218" />
      <text className={styles.fold} x="161" y="326">pli du tissu</text>
    </g>
  </svg>
}

export default function PatronGratuit() {
  return <article className={styles.page}>
    <div className={styles.inner}>
      <Link href="/#patron" className={styles.back}>Retour à l’accueil</Link>
      <header className={styles.intro}>
        <div>
          <h1><span>Patron gratuit</span> Coudre un <em>chouchou</em></h1>
          <p>Tu as une chute de coton de 50 × 10&nbsp;cm&nbsp;? Prévois aussi du fil assorti et un élastique plat de 5 à 8&nbsp;mm de large.</p>
          <a className={styles.download} href="/patron-gratuit/chouchou.pdf" download="chouchou.pdf">
            <Download size={20} aria-hidden="true" /> Télécharger le patron
          </a>
          <p className={styles.detail}>PDF gratuit · 1 page A4 · Sans inscription</p>
        </div>
        <PlanDeCoupe />
      </header>
      <ol className={styles.steps} role="list">
        <li>
          <h2>Imprime à 100&nbsp;%</h2>
          <p>Choisis «&nbsp;Taille réelle&nbsp;» et le format A4 paysage. Vérifie à la règle que le carré mesure bien 5&nbsp;cm de côté.</p>
        </li>
        <li>
          <h2>Coupe au pli</h2>
          <p>Découpe le patron de 25 × 10&nbsp;cm. Plie le coton en deux et aligne le côté fléché sur le pli. Coupe les deux épaisseurs sur les trois autres côtés.</p>
        </li>
        <li>
          <h2>Couds ton chouchou</h2>
          <p>Déplie ta bande de 50 × 10&nbsp;cm, puis plie-la dans la longueur, endroit contre endroit. Couds à 1&nbsp;cm du bord. Les marges sont comprises.</p>
          <Link className={styles.guide} href="/blog/chouchou">Suivre le tuto du chouchou</Link>
        </li>
      </ol>
    </div>
  </article>
}
