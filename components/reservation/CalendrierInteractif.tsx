'use client'

import { Suspense, useEffect, useState, type ReactNode } from 'react'
import styles from './Seances.module.css'

// Une ouverture directe doit livrer les dates en HTML, même sans JavaScript.
// Figer le choix initial pour qu’une action serveur (elle aussi par fetch)
// ne remonte pas le formulaire au moment où le participant reçoit son reçu.
export function ChargementPlanning({ navigation, children }: { navigation: boolean; children: ReactNode }) {
  const [progressive] = useState(navigation)
  if (!progressive) return <>{children}</>
  return <Suspense fallback={<div className={styles.empty}>
    <p className={styles.loading} role="status">Chargement des ateliers…</p>
  </div>}>{children}</Suspense>
}

// Le HTML peut s’afficher avant les gestionnaires du calendrier sur une connexion lente.
export default function CalendrierInteractif({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false)
  useEffect(() => setReady(true), [])

  return <fieldset disabled={!ready} aria-busy={!ready} className="relative min-w-0" aria-label="Calendrier des ateliers">
    {!ready && <p role="status" className="absolute inset-x-0 top-0 z-10 rounded-xl bg-white p-3 text-center">Chargement du calendrier…</p>}
    <noscript>Activez JavaScript pour utiliser le calendrier ou contactez le Studio.</noscript>
    {children}
  </fieldset>
}
