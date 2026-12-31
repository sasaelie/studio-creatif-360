import { useEffect, type RefObject } from 'react'

function lisser(value: number) {
  const part = Math.max(0, Math.min(1, value))
  return part * part * (3 - 2 * part)
}

export function useFiligrane(cadre: RefObject<HTMLElement>) {
  useEffect(() => {
    const racine = cadre.current
    if (!racine) {
      console.warn('[useFiligrane.ts > useFiligrane] Récit introuvable, élément reçu', racine)
      return
    }
    const dessins = Array.from(racine.querySelectorAll<HTMLElement>('[data-scene]'))
    if (!dessins.length) {
      console.warn('[useFiligrane.ts > useFiligrane] Aucun dessin dans la section reçue', racine.id)
      return
    }

    const mouvement = matchMedia('(prefers-reduced-motion: no-preference) and (forced-colors: none)')
    let trame = 0
    function tracer() {
      trame = 0
      if (!racine || !mouvement.matches) return
      // Mesurer le cadre fixe, jamais la couche illustrée qui se déplace à l’intérieur.
      const hauteur = window.innerHeight
      if (!hauteur) return
      const cadres = dessins.map(dessin => dessin.getBoundingClientRect())
      cadres.forEach(({ top, height }, index) => {
        const illustration = dessins[index]
        // Un saut d’ancre peut faire sortir une scène en une seule trame.
        if (top > hauteur + 60 || top + height < -60) {
          if (illustration.style.getPropertyValue('--couleur') !== '0') {
            illustration.style.setProperty('--couleur', '0')
          }
          return
        }
        const centre = (top + height / 2) / hauteur
        const couleur = lisser((.92 - centre) / .42) * lisser((centre + .12) / .4)
        const passage = Math.max(-1, Math.min(1, 2 * centre - 1))
        const entree = lisser((centre - .46) / .52)
        illustration.style.setProperty('--couleur', couleur.toFixed(3))
        illustration.style.setProperty('--passage', passage.toFixed(3))
        illustration.parentElement?.style.setProperty('--entree-texte', entree.toFixed(3))
      })
    }

    function actualiser() {
      if (!trame && mouvement.matches) trame = requestAnimationFrame(tracer)
    }
    function configurer() {
      if (!racine) return
      racine.toggleAttribute('data-filigrane', mouvement.matches)
      window.removeEventListener('scroll', actualiser)
      if (mouvement.matches) {
        window.addEventListener('scroll', actualiser, { passive: true })
        actualiser()
      } else {
        for (const dessin of dessins) {
          dessin.style.removeProperty('--couleur')
          dessin.style.removeProperty('--passage')
          dessin.parentElement?.style.removeProperty('--entree-texte')
        }
      }
    }

    const observateur = typeof ResizeObserver === 'function' ? new ResizeObserver(actualiser) : null
    observateur?.observe(document.body)
    observateur?.observe(racine)
    mouvement.addEventListener('change', configurer)
    window.addEventListener('resize', actualiser)
    window.addEventListener('pageshow', actualiser)
    configurer()
    return () => {
      cancelAnimationFrame(trame)
      observateur?.disconnect()
      mouvement.removeEventListener('change', configurer)
      window.removeEventListener('scroll', actualiser)
      window.removeEventListener('resize', actualiser)
      window.removeEventListener('pageshow', actualiser)
      racine.removeAttribute('data-filigrane')
    }
  }, [cadre])
}
