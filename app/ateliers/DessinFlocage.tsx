'use client'

import { useEffect, useState } from 'react'
import styles from './Ateliers.module.css'

export default function DessinFlocage() {
  const [touch, setTouch] = useState<number | null>(null)
  useEffect(() => setTouch(0), [])
  useEffect(() => {
    if (!touch) return
    const timer = window.setTimeout(() => setTouch(0), 1800)
    return () => window.clearTimeout(timer)
  }, [touch])

  return <li className={styles.upcoming} data-upcoming="" data-color={Boolean(touch)}>
    <div className={styles.presentation}>
      <h2>Dessin et flocage</h2>
      <p>Vous dessinez un motif sur le papier, puis vous le transférez sur un T-shirt à la presse.</p>
      <span className={styles.soon} id="statut-dessin">En préparation</span>
    </div>
    <div className={styles.scene} aria-hidden="true" />
    {touch !== null && <button type="button" className={styles.colorize} aria-label="Colorer l’illustration"
      aria-describedby="statut-dessin" onClick={() => setTouch(value => (value ?? 0) + 1)} />}
  </li>
}
