'use client'

import { useEffect, useRef } from 'react'
import styles from './Salut.module.css'

function Main() {
  return <g className={styles.main} data-paume="">
    <path d="M-23 16L-23-4C-23-21-35-32-37-56L-42-82
      C-44-93-32-96-29-85L-22-61L-26-103C-27-115-13-116-12-104L-7-65
      L-6-114C-6-126 9-125 9-113L9-65L17-103C20-114 33-110 31-99
      L25-51C35-59 40-68 50-66C57-64 57-58 52-52
      C43-41 41-28 31-18Q22-10 23 0L23 16Z" />
    <path d="M25-51Q10-41 10-29" fill="none" strokeWidth="3" />
  </g>
}

// Chaque manche pivote autour de son coude, la paume suit au niveau du poignet.
function Manche() {
  return <g className={styles.bras} data-bras="">
    {/* Seule la longueur visible du tissu change quand l’avant-bras se lève. */}
    <path fill="var(--laine)" d="M-58-4C-63 73 56 74 58-4" />
    <path className={styles.manche} fill="var(--laine)" d="M-58-4Q-58-69-41-154L41-154Q59-70 58-4" />
    <g className={styles.poignet}>
      <Main />
      <path fill="var(--laine)" d="M-40-2Q0 6 40-2L45 31Q0 41-45 31Z" />
      <path strokeOpacity=".35" strokeWidth="3" fill="none" d="M-27 4L-30 30M-9 5L-10 33M9 5L10 33M27 4L30 30" />
    </g>
    <path strokeOpacity=".3" strokeWidth="3" fill="none" d="M-45 3Q-34 2-23 12" />
  </g>
}

function Enfant() {
  return <g className={styles.enfant} data-salut="enfant">
    {/* Le crayon reste dans l’autre main, le papier redevient visible. */}
    <path fill="#fefefe" stroke="none" d="M350 681L405 667Q449 679 478 764L462 783L362 780Z" />
    <path fill="none" d="M331 747L490 749M447 749L476 780" />
    <path fill="var(--laine)" stroke="none" d="M348 658L407 656L423 701Q425 737 371 730L341 721Z" />
    <path fill="none" d="M405 639Q417 692 423 700" />
    <g transform="translate(378 701) scale(-.72 .72)"><Manche /></g>
  </g>
}

function Mascotte() {
  return <g className={styles.mascotte} data-salut="mascotte">
    <path fill="#fefefe" stroke="none" d="M433 555L584 555L594 579L656 731L612 737L507 737L439 714Z" />
    <path fill="var(--laine)" stroke="none" d="M593 551L664 565L700 650L699 694Q649 749 595 675L592 579Z" />
    <path fill="none" d="M592 528Q591 619 598 659" />
    <g transform="translate(652 675) scale(1.05)"><Manche /></g>
  </g>
}

function Couturiere() {
  return <g className={styles.couturiere} data-salut="couturiere">
    {/* Le pan de tissu retombe du côté de la main levée. */}
    <path fill="var(--laine)" stroke="none" d="M1294 469L1384 452L1442 546L1494 668L1452 739L1376 699L1365 572L1303 523Z" />
    <path fill="#fff1e8" stroke="none" d="M1296 487L1361 486L1347 626L1330 611L1298 540Z" />
    <path fill="none" d="M1290 487Q1335 488 1364 486L1346 614" />
    <path fill="none" stroke="#d7a29a" strokeWidth="3" strokeDasharray="9 10" d="M1294 500L1341 501" />
    <path fill="none" d="M1433 513Q1411 556 1421 612" />
    <g transform="translate(1452 705) scale(-1.07 1.07)"><Manche /></g>
  </g>
}

export default function Salut() {
  const dessin = useRef<SVGSVGElement>(null)
  useEffect(() => {
    const calque = dessin.current
    const image = calque?.parentElement?.querySelector('img')
    if (!calque || !image) {
      console.warn('[Salut.tsx > Salut] Illustration absente, image reçue', image)
      return
    }
    // Ne jamais afficher les mains avant que la table ne soit chargée.
    const saluer = () => calque.setAttribute('data-pret', '')
    const echec = () => console.warn('[Salut.tsx > Salut] Image indisponible', image.currentSrc)
    if (image.complete) {
      if (image.naturalWidth) saluer()
      else echec()
      return
    }
    image.addEventListener('load', saluer, { once: true })
    image.addEventListener('error', echec, { once: true })
    return () => {
      image.removeEventListener('load', saluer)
      image.removeEventListener('error', echec)
    }
  }, [])

  return <svg ref={dessin} className={styles.salut} viewBox="0 0 1536 1024" aria-hidden="true"
    stroke="#302d54" strokeWidth="4.3" strokeLinejoin="round" strokeLinecap="round">
    <Mascotte />
    <Enfant />
    <Couturiere />
  </svg>
}
