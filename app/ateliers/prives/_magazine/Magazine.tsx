'use client'

import { useEffect, useRef, type ReactNode } from 'react'
import styles from './Magazine.module.css'

export default function Magazine({ children, theme }: { children: ReactNode; theme: string }) {
  const ref = useRef<HTMLElement>(null)

  useEffect(() => {
    const article = ref.current
    if (!article) return
    const media = window.matchMedia('(prefers-reduced-motion: no-preference) and (forced-colors: none)')
    let stop: (() => void) | undefined
    let disposed = false

    async function sync() {
      stop?.()
      stop = undefined
      if (!media.matches || !article) return
      try {
        const { feuilleter } = await import('./feuilleter')
        if (!disposed && media.matches && !stop) stop = feuilleter(article)
      } catch (error) {
        console.warn('[Magazine.tsx > sync] Édition statique, animations indisponibles', error)
      }
    }
    void sync()
    media.addEventListener('change', sync)
    return () => {
      disposed = true
      media.removeEventListener('change', sync)
      stop?.()
    }
  }, [])

  return <article className={styles.edition} data-scene-text="" data-relief="magazine" data-theme={theme} ref={ref}>{children}</article>
}
