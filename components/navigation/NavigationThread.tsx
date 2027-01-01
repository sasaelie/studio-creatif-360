'use client'

import { useEffect, useOptimistic, useState } from 'react'
import Flower from './Flower'
import styles from './NavigationThread.module.css'

export default function NavigationThread() {
  // Comme useLinkStatus, l’état optimiste disparaît dès que React termine ou
  // abandonne la transition, même si la destination change en cours de route.
  const [pending, setPending] = useOptimistic(false)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const begin = () => setPending(true)
    window.addEventListener('studio:navigation', begin)
    return () => window.removeEventListener('studio:navigation', begin)
  }, [setPending])

  useEffect(() => {
    if (!pending) {
      setVisible(false)
      return
    }
    const timer = window.setTimeout(() => setVisible(true), 200)
    return () => window.clearTimeout(timer)
  }, [pending])

  const show = pending && visible
  return <div className={styles.thread} role="status" data-loading={show || undefined}>
    <svg aria-hidden="true" viewBox="0 0 192 24">
      <path className={styles.line} pathLength="1" d="M0 12C64 -4 128 28 192 12"
        fill="none" stroke="#b53e67" strokeWidth="1.8" strokeLinecap="round" />
      <g className={styles.travel}><Flower className={styles.flower} /></g>
    </svg>
    <span className="sr-only">{show ? 'Chargement…' : ''}</span>
  </div>
}
