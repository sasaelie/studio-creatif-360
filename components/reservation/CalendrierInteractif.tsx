'use client'

import { useEffect, useState, type ReactNode } from 'react'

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
