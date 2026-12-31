import { useEffect, type RefObject } from 'react'

function intensite(distance: number) {
  const part = Math.max(0, Math.min(1, (0.63 - Math.abs(distance)) / 0.42))
  return part * part * (3 - 2 * part)
}

export function useFiligrane(cadre: RefObject<HTMLElement>) {
  useEffect(() => {
    const racine = cadre.current
    if (!racine) {
      console.warn('[useFiligrane.ts > useFiligrane] Récit introuvable, élément reçu', racine)
      return
    }
    const etapes = Array.from(racine.querySelectorAll<HTMLElement>('[data-etape]'))
    const dessins = Array.from(racine.querySelectorAll<HTMLElement>('[data-scene]'))
    const fond = dessins[0]?.parentElement
    if (!fond || etapes.length !== dessins.length || !etapes.length) {
      console.warn('[useFiligrane.ts > useFiligrane] Nombre d’étapes et de scènes incompatible', etapes.length, dessins.length)
      return
    }

    const mouvement = matchMedia('(prefers-reduced-motion: no-preference) and (min-height: 32rem) and (forced-colors: none)')
    let trame = 0
    function tracer() {
      trame = 0
      if (!racine || !fond || !mouvement.matches) return
      const limite = racine.getBoundingClientRect()
      if (limite.top > innerHeight || limite.bottom < 0) return

      // La barre d’adresse mobile peut changer innerHeight sans déplacer le fond.
      const centre = fond.getBoundingClientRect().top
      const forces = etapes.map(etape => {
        const { top, height } = etape.getBoundingClientRect()
        return intensite((top + height / 2 - centre) / Math.max(height, 1))
      })
      forces.forEach((force, index) => {
        dessins[index].style.setProperty('--encre', force.toFixed(3))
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
