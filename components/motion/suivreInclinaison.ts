export const mouvementsAutorises = '(prefers-reduced-motion: no-preference) and (forced-colors: none)'
const borne = (n: number) => Math.max(-1, Math.min(1, n))

// La zone mesurée reste fixe. Chaque support compose ce signal avec son propre défilement.
export function suivreInclinaison(zone: HTMLElement, selecteur?: string, reflet = false) {
  const elements = selecteur ? Array.from(zone.querySelectorAll<HTMLElement>(selecteur)) : [zone]
  const plans = elements.map(element => ({ element, x: 0, y: 0, visible: true }))
  let pointeur: typeof plans[number] | undefined
  let sourisX = 0, sourisY = 0
  let mobileX = 0, mobileY = 0
  let origine: { beta: number; gamma: number } | undefined
  let premiereMesure: (() => void) | undefined
  let frame = 0, instant = 0
  let defiler = reflet

  function programmer() {
    if (!frame && !document.hidden) frame = requestAnimationFrame(dessiner)
  }

  function dessiner(maintenant: number) {
    frame = 0
    // Même amortissement à 60 et à 120 Hz, arrêt complet dès le retour au repos.
    const gain = 1 - Math.exp(-Math.min(maintenant - instant || 16, 32) / 78)
    instant = maintenant
    if (defiler) {
      defiler = false
      const { top, height } = zone.getBoundingClientRect()
      const decalage = borne((innerHeight * .11 - top) / Math.max(height, 1))
      zone.style.setProperty('--reflet-page', decalage.toFixed(3))
    }
    for (const plan of plans) {
      if (!plan.visible) continue
      const x = plan === pointeur ? sourisX : mobileX
      const y = plan === pointeur ? sourisY : mobileY
      if (plan.x === x && plan.y === y) continue
      const repos = Math.max(Math.abs(x - plan.x), Math.abs(y - plan.y)) < .003
      plan.x = repos ? x : plan.x + gain * (x - plan.x)
      plan.y = repos ? y : plan.y + gain * (y - plan.y)
      plan.element.style.setProperty('--inclinaison-x', plan.x.toFixed(3))
      plan.element.style.setProperty('--inclinaison-y', plan.y.toFixed(3))
      if (!repos) programmer()
    }
  }

  const observation = new IntersectionObserver(entrees => {
    for (const entree of entrees) {
      const plan = plans.find(p => p.element === entree.target)
      if (plan) plan.visible = entree.isIntersecting
    }
    programmer()
  })
  const ecoute = new AbortController()
  const options = { passive: true, signal: ecoute.signal }
  function quitter() {
    pointeur = undefined
    programmer()
  }
  for (const plan of plans) {
    const { element } = plan
    observation.observe(element)
    element.addEventListener('pointermove', event => {
      if (event.pointerType === 'touch') return
      const r = element.getBoundingClientRect()
      if (!r.width || !r.height) return
      pointeur = plan
      sourisX = borne(2 * (event.clientX - r.left) / r.width - 1)
      sourisY = borne(2 * (event.clientY - r.top) / r.height - 1)
      programmer()
    }, options)
    element.addEventListener('pointerleave', quitter, options)
    element.addEventListener('pointercancel', quitter, options)
  }
  window.addEventListener('blur', quitter, options)
  if (reflet) {
    const suivre = () => { defiler = true; programmer() }
    window.addEventListener('scroll', suivre, options)
    window.addEventListener('resize', suivre, options)
    programmer()
  }

  function recalibrer() {
    origine = undefined
    mobileX = mobileY = 0
    quitter()
  }
  function orienter({ beta, gamma }: DeviceOrientationEvent) {
    if (document.hidden || beta === null || gamma === null || !Number.isFinite(beta) || !Number.isFinite(gamma)) return
    // Même à plat (0, 0), une mesure valide prouve que le capteur est accessible.
    premiereMesure?.()
    premiereMesure = undefined
    // Le premier échantillon correspond à la position naturelle du téléphone.
    origine ??= { beta, gamma }
    const angle = (screen.orientation?.angle ?? Number(window.orientation ?? 0)) * Math.PI / 180
    const droite = ((gamma - origine.gamma + 270) % 180) - 90
    const bas = ((beta - origine.beta + 540) % 360) - 180
    const x = borne((droite * Math.cos(angle) + bas * Math.sin(angle)) / 18)
    const y = borne((bas * Math.cos(angle) - droite * Math.sin(angle)) / 22)
    if (Math.abs(x - mobileX) < .015 && Math.abs(y - mobileY) < .015) return
    mobileX = x
    mobileY = y
    programmer()
  }
  screen.orientation?.addEventListener('change', recalibrer, options)
  window.addEventListener('orientationchange', recalibrer, options)

  function reprendre() {
    window.removeEventListener('deviceorientation', orienter)
    if (!document.hidden) window.addEventListener('deviceorientation', orienter, options)
    recalibrer()
  }
  function restaurer(event: PageTransitionEvent) {
    if (event.persisted) reprendre()
  }
  return {
    capteur(confirmer?: () => void) {
      premiereMesure = confirmer
      document.addEventListener('visibilitychange', reprendre, options)
      window.addEventListener('pageshow', restaurer, options)
      reprendre()
    },
    suspendreCapteur() {
      premiereMesure = undefined
      document.removeEventListener('visibilitychange', reprendre)
      window.removeEventListener('pageshow', restaurer)
      window.removeEventListener('deviceorientation', orienter)
      recalibrer()
    },
    arreter() {
      ecoute.abort()
      observation.disconnect()
      cancelAnimationFrame(frame)
      zone.style.removeProperty('--reflet-page')
      for (const element of elements) {
        element.style.removeProperty('--inclinaison-x')
        element.style.removeProperty('--inclinaison-y')
      }
    },
  }
}
