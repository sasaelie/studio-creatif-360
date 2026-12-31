import { useEffect, useState } from 'react'
import styles from './Bento.module.css'

export default function AppareilPhoto() {
  // Sans JavaScript, conserver le dessin sans présenter de commande inactive.
  const [prise, setPrise] = useState<number | null>(null)
  useEffect(() => setPrise(0), [])
  useEffect(() => {
    if (!prise) return
    // Le retour à la couleur initiale fonctionne même lorsque les animations sont coupées.
    const timer = window.setTimeout(() => setPrise(n => n === prise ? 0 : n), 1000)
    return () => window.clearTimeout(timer)
  }, [prise])
  return <>
    {prise !== null && <button type="button" className={styles.declencheur}
      aria-label="Dans l’atelier, allumer le flash de l’illustration" aria-describedby="statut-photos"
      onClick={() => setPrise(n => (n ?? 0) + 1)} />}
    <div className={styles.motif}>
      {/* Seul le dessin redémarre à chaque appui, le bouton garde le focus. */}
      <DessinPhoto key={prise} active={Boolean(prise)} />
    </div>
  </>
}

function DessinPhoto({ active }: { active: boolean }) {
  return <svg className={styles.illustration} data-photo="" data-flash={active || undefined} aria-hidden="true" focusable="false" viewBox="0 0 130 87">
    <g transform="rotate(6 65 46)">
      <path className={styles.poussoir} d="M32 26V18H45V27" fill="#c8b8e3" />
      <path d="M47 29L54 13H80L87 29Z" fill="#c8b8e3" />
      <rect x="20" y="24" width="92" height="52" rx="10" />
      <path d="M20 39H112V63H20Z" fill="#c8b8e3" />
      <circle cx="66" cy="50" r="21" />
      <g className={styles.objectif}>
        <circle cx="66" cy="50" r="16" fill="#acd1c2" />
        <circle cx="60" cy="44" r="4" />
      </g>
      <circle cx="98" cy="32" r="3" fill="#ec91a9" />
    </g>
    <path data-plus="" className={styles.plus}
      d="M109 5 Q110 14 119 15 Q110 16 109 25 Q108 16 99 15 Q108 14 109 5Z" />
  </svg>
}
