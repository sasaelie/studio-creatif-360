'use client'

import { useEffect, useRef, type ReactNode } from 'react'
import { mouvementsAutorises } from '@/components/motion/suivreInclinaison'
import styles from './AteliersPrives.module.css'

// Mesurer les cadres fixes, déplacer uniquement les tissus. Les liens ne bougent pas.
function suivreLeDefilement(collection: HTMLElement) {
  const cadres = Array.from(collection.querySelectorAll<HTMLElement>('[data-silhouette]'))
  let frame = 0

  function placer() {
    frame = 0
    const hauteur = Math.max(1, window.innerHeight)
    const positions = cadres.map(cadre => {
      const { top, height } = cadre.getBoundingClientRect()
      return Math.max(-1, Math.min(1, (2 * top + height - hauteur) / hauteur))
    })
    cadres.forEach((cadre, index) => {
      const position = positions[index]
      cadre.style.setProperty('--position', position.toFixed(3))
      cadre.style.setProperty('--proximite', (1 - position ** 2).toFixed(3))
    })
  }

  function planifier() {
    if (!frame) frame = requestAnimationFrame(placer)
  }
  const observer = new ResizeObserver(planifier)
  observer.observe(collection)
  window.addEventListener('scroll', planifier, { passive: true })
  window.addEventListener('resize', planifier)
  placer()
  return () => {
    window.removeEventListener('scroll', planifier)
    window.removeEventListener('resize', planifier)
    observer.disconnect()
    cancelAnimationFrame(frame)
    cadres.forEach(cadre => {
      cadre.style.removeProperty('--position')
      cadre.style.removeProperty('--proximite')
    })
  }
}

export default function ReliefVetements({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLElement>(null)
  useEffect(() => {
    const collection = ref.current
    if (!collection) return
    const media = matchMedia(mouvementsAutorises)
    let stop: (() => void) | undefined
    const sync = () => {
      stop?.()
      stop = media.matches ? suivreLeDefilement(collection) : undefined
    }
    sync()
    media.addEventListener('change', sync)
    return () => {
      media.removeEventListener('change', sync)
      stop?.()
    }
  }, [])

  return <section ref={ref} className={styles.collection} aria-labelledby="titre-projets" data-relief="planche">{children}</section>
}
