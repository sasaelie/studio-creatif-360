'use client'

import { useEffect, useRef } from 'react'
import styles from './Salut.module.css'

function Main() {
  return <g className={styles.main}>
    <path d="M-29 12L-30-9Q-32-24-46-47L-66-76C-71-86-61-95-52-87L-31-68
      L-44-123C-46-137-33-140-28-127L-14-79L-17-145C-17-159-1-159 0-145L4-81
      L12-139C14-151 29-149 28-135L21-76L37-114C43-125 56-119 52-106L40-62
      C38-37 25-26 25-10L26 12Z" />
    <path d="M-31-68Q-11-55-12-36" fill="none" strokeWidth="3" />
  </g>
}

// Chaque manche pivote autour de son coude, la paume suit au niveau du poignet.
function Manche() {
  return <g className={styles.bras} data-bras="">
    <g transform="translate(0 -175)"><Main /></g>
    <path fill="var(--laine)" d="M-46-181Q-78-7-65 24C-50 67 22 75 54 28Q76-4 49-181Z" />
    <path fill="var(--laine)" d="M-48-181Q-3-170 49-181L53-139Q3-125-54-139Z" />
    <path strokeOpacity=".36" strokeWidth="3" fill="none" d="M-30-176L-34-136M-8-173L-9-133M14-173L16-133M33-176L36-136M-47-21Q-35-9-33 10" />
  </g>
}

function Enfant() {
  return <g className={styles.enfant} data-salut="enfant">
    {/* Le crayon reste dans l’autre main, le papier redevient visible. */}
    <path fill="#fefefe" stroke="none" d="M350 681L405 667Q449 679 478 764L462 783L362 780Z" />
    <path fill="none" d="M331 747L490 749M447 749L476 780" />
    <path fill="var(--laine)" stroke="none" d="M348 658L407 656L423 701Q425 737 371 730L341 721Z" />
    <path fill="none" d="M405 639Q417 692 423 700" />
    <g transform="translate(378 697) scale(-.64 .64)"><Manche /></g>
  </g>
}

function Mascotte() {
  return <g className={styles.mascotte} data-salut="mascotte">
    <path fill="#fefefe" stroke="none" d="M433 555L584 555L587 584L566 653L588 712L439 714Z" />
    <path fill="var(--laine)" stroke="none" d="M594 547L664 565L700 650L684 711Q618 749 584 646L594 575Z" />
    <path fill="none" d="M592 528L592 602" />
    <g transform="translate(656 663) scale(1.05)"><Manche /></g>
  </g>
}

function Couturiere() {
  return <g className={styles.couturiere} data-salut="couturiere">
    {/* Le pan de tissu retombe du côté de la main levée. */}
    <path fill="var(--laine)" stroke="none" d="M1294 469L1384 452L1442 546L1494 668L1452 739L1386 705L1368 593L1303 523Z" />
    <path fill="#fff1e8" stroke="none" d="M1296 487L1359 484L1344 595L1324 578L1298 540Z" />
    <path fill="none" d="M1290 487Q1335 488 1358 486L1344 601" />
    <path fill="none" stroke="#d7a29a" strokeWidth="3" strokeDasharray="9 10" d="M1294 500L1341 501" />
    <path fill="none" d="M1433 513Q1411 556 1421 612" />
    <g transform="translate(1452 701) scale(-1.07 1.07)"><Manche /></g>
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
