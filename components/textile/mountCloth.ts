import { createCloth, type Grip } from './clothPhysics'
import { listenToCloth } from './clothGestures'
import type { createRenderer } from './clothRenderer'

type Renderer = ReturnType<typeof createRenderer>

function animate(table: HTMLElement, link: HTMLAnchorElement, renderer: Renderer, cloth: ReturnType<typeof createCloth>) {
  let grip: Grip | null = null
  let frame = 0, previous = 0, until = 0, remaining = 0
  let progress = 0, measure = true, visible = true
  let start: number | undefined
  const openingTime = 740
  const step = 1000 / 60

  function tick(time: number) {
    frame = 0
    if (!visible || document.hidden) return
    if (measure) {
      const bounds = link.getBoundingClientRect()
      progress = Math.max(0, Math.min(1, (innerHeight - bounds.top) / (innerHeight + bounds.height)))
      measure = false
    }
    if (start === undefined) {
      start = time
      until = time + openingTime + 470
    }
    const age = Math.max(0, time - start)
    const opening = grip ? 0 : Math.pow(Math.max(0, 1 - age / openingTime), 2)
    remaining += Math.min(3 * step, Math.max(0, time - previous))
    previous = time
    while (remaining >= step) {
      cloth.advance(grip, opening)
      remaining -= step
    }
    renderer.draw(progress)
    if (time < until) frame = requestAnimationFrame(tick)
  }

  function wake(duration: number) {
    until = Math.max(until, performance.now() + duration)
    if (!frame && visible && !document.hidden) frame = requestAnimationFrame(tick)
  }

  const stopGestures = listenToCloth(link, next => {
    grip = next
    if (next?.kind === 'press') {
      // Un aller-retour du doigt peut tenir entre deux rafraîchissements.
      cloth.advance(next, 0)
      cloth.advance(next, 0)
      renderer.draw(progress)
    }
    table.dataset.cloth = next?.kind ?? 'ready'
    wake(650)
  })
  const scroll = () => { measure = true; wake(0) }
  const resize = new ResizeObserver(() => {
    renderer.resize(link.offsetWidth)
    scroll()
  })
  const observer = new IntersectionObserver(entries => {
    visible = entries[0].isIntersecting
    if (visible) scroll()
  })
  observer.observe(link)
  resize.observe(link)
  window.addEventListener('scroll', scroll, { passive: true })
  document.addEventListener('visibilitychange', scroll)
  table.dataset.cloth = 'ready'
  return () => {
    stopGestures()
    cancelAnimationFrame(frame)
    resize.disconnect()
    observer.disconnect()
    window.removeEventListener('scroll', scroll)
    document.removeEventListener('visibilitychange', scroll)
    delete table.dataset.cloth
  }
}

export function mountCloth(table: HTMLElement, link: HTMLAnchorElement, canvas: HTMLCanvasElement) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let version = 0
  let renderer: Renderer | undefined
  let stop: (() => void) | undefined
  let nearby = false

  function reset() {
    version++
    stop?.()
    stop = undefined
    renderer?.dispose()
    renderer = undefined
  }

  async function load() {
    if (reduced.matches || !nearby || renderer) return
    const request = ++version
    const image = link.querySelector('img')
    if (!image) {
      console.warn('[mountCloth.ts > load] Impression absente pour', link.pathname)
      return
    }
    try {
      const context = canvas.getContext('webgl2', { alpha: true, antialias: true })
      if (!context) {
        console.warn('[mountCloth.ts > load] WebGL2 indisponible, illustration statique', context)
        return
      }
      const satin = new Image()
      satin.src = '/satin-atelier.webp'
      // srcset corrige naturalWidth en fonction de la densité. WebGL attend les pixels du fichier.
      const print = new Image()
      print.src = image.currentSrc || image.src
      const [module] = await Promise.all([import('./clothRenderer'), print.decode(), satin.decode()])
      if (version !== request || context.isContextLost()) return
      const cloth = createCloth()
      renderer = module.createRenderer(canvas, context, print, satin, cloth.points)
      renderer.resize(link.offsetWidth)
      renderer.draw(.5)
      const fault = context.getError()
      if (fault !== context.NO_ERROR) throw new Error('Initialisation WebGL impossible, code ' + fault)
      stop = animate(table, link, renderer, cloth)
    } catch (error) {
      if (version !== request) return
      reset()
      console.error('[mountCloth.ts > load] Rendu 3D indisponible, illustration statique', error)
    }
  }

  function onMotionChange() {
    reset()
    if (!reduced.matches) void load()
  }

  function onLoss(event: Event) {
    event.preventDefault()
    console.warn('[mountCloth.ts > onLoss] Retour à la fiche imprimée après', event.type)
    reset()
  }

  // L’image et son lien sont utilisables pendant le téléchargement du moteur 3D.
  const approach = new IntersectionObserver(entries => {
    nearby = entries[0].isIntersecting
    if (nearby) void load()
  }, { rootMargin: '120px' })
  approach.observe(link)
  reduced.addEventListener('change', onMotionChange)
  canvas.addEventListener('webglcontextlost', onLoss)
  canvas.addEventListener('webglcontextrestored', load)
  return () => {
    approach.disconnect()
    reduced.removeEventListener('change', onMotionChange)
    canvas.removeEventListener('webglcontextlost', onLoss)
    canvas.removeEventListener('webglcontextrestored', load)
    reset()
  }
}
