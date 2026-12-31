import { useEffect, type RefObject } from 'react'

function lisser(value: number) {
  const part = Math.max(0, Math.min(1, value))
  return part * part * (3 - 2 * part)
}

function ajuster(element: HTMLElement, variable: string, valeur: number) {
  const mesure = valeur.toFixed(3)
  if (element.style.getPropertyValue(variable) !== mesure) element.style.setProperty(variable, mesure)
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
        const centre = (top + height / 2) / hauteur
        // Le fond reste derrière le texte même quand son repère sort de l’écran.
        const recul = lisser((.5 - centre) / .52)
        const couleur = lisser((.92 - centre) / .42) * (1 - recul)
        ajuster(illustration, '--couleur', couleur)
        ajuster(illustration, '--recul', recul)
        const chapitre = illustration.parentElement
        if (chapitre) ajuster(chapitre, '--entree-texte', lisser((centre - .5) / .48))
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
          dessin.style.removeProperty('--recul')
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
