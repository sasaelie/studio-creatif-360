'use client'

import { useEffect } from 'react'
import { Home, RotateCcw } from 'lucide-react'
import buttons from '@/components/ui/ActionLink.module.css'
import Link from 'next/link'

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error('[error.tsx > ErrorPage] Affichage de la page impossible ; erreur reçue :', { message: error.message, digest: error.digest })
  }, [error])
  return <section className="error-panel">
    <h1>La page n’a pas pu <em>s’afficher</em></h1>
    <p>Vous pouvez relancer le chargement ou retrouver les ateliers depuis l’accueil.</p>
    <div className={buttons.group}>
      <button className={buttons.action} onClick={reset}><RotateCcw size={18} aria-hidden="true" /> Réessayer</button>
      <Link href="/" className={buttons.action}><Home size={18} aria-hidden="true" /> Retour à l’accueil</Link>
    </div>
  </section>
}
