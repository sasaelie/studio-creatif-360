'use client'

import { useEffect, useRef } from 'react'
import styles from './Fleur.module.css'

export default function Fleur() {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const fleur = ref.current
    const accueil = fleur?.parentElement
    if (!fleur || !accueil) return

    const media = matchMedia('(prefers-reduced-motion: no-preference) and (forced-colors: none)')
    let generation = 0
    let arreter: (() => void) | undefined
    function nettoyer() {
      generation++
      arreter?.()
      arreter = undefined
    }
    async function synchroniser() {
      nettoyer()
      if (!media.matches || !accueil || !fleur) return
      const demande = generation
      try {
        // Garder le dessin statique tant que le module n’est pas chargé.
        const { suivreLeFil } = await import('./trajetFleur')
        if (demande === generation) arreter = suivreLeFil(accueil, fleur)
      } catch (error) {
        console.error('[Fleur.tsx > synchroniser] Fleur statique, animation indisponible', error)
      }
    }
    media.addEventListener('change', synchroniser)
    void synchroniser()
    return () => {
      media.removeEventListener('change', synchroniser)
      nettoyer()
    }
  }, [])

  return <div ref={ref} className={styles.fleur} data-fleur="" aria-hidden="true">
    <svg viewBox="-23 -23 46 46"><use href="#motif-studio" /></svg>
  </div>
}
