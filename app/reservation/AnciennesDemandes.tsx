'use client'

import { useEffect } from 'react'

// Les anciens favoris contiennent une ancre, invisible pour le serveur.
export default function AnciennesDemandes() {
  useEffect(() => {
    function redirectRequest() {
      const { hash } = location
      if (hash === '#prive' || hash === '#anniversaire') location.replace('/ateliers' + hash)
    }
    redirectRequest()
    window.addEventListener('hashchange', redirectRequest)
    return () => window.removeEventListener('hashchange', redirectRequest)
  }, [])
  return null
}
