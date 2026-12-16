import type { createSurface } from './fabricSurface'

type Press = {
  link: HTMLAnchorElement
  frame: HTMLElement
  id: number
  x: number
  y: number
  start: number
  release: number
}

export function listenToFabric(track: HTMLUListElement) {
  const events = new AbortController()
  const { signal } = events
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  let surface: ReturnType<typeof createSurface> | undefined
  let press: Press | null = null
  // Le relâchement peut arriver après la fin de l’animation de retour.
  let cancelledLink: HTMLAnchorElement | null = null
  let frameId = 0, pending = 0

  async function prepare() {
    if (motion.matches || surface) return
    try {
      const module = await import('./fabricSurface')
      if (!signal.aborted && !motion.matches && !surface) surface = module.createSurface()
    } catch (error) {
      console.warn('[pressFabric.ts > prepare] Pli CSS de secours, moteur indisponible', error)
    }
  }

  function clearFold() {
    cancelAnimationFrame(frameId)
    surface?.detach()
    if (!press) return
    delete press.frame.dataset.fold
    press.frame.style.removeProperty('--pressure')
    press.frame.style.removeProperty('--pin')
    press = null
  }

  function animate() {
    if (!press) return
    const age = performance.now() - press.start
    const release = press.release ? Math.max(0, performance.now() - press.release) / 215 : 0
    if (release >= 1) return clearFold()
    const strength = (.32 + .68 * Math.sin(Math.min(1, age / 110) * Math.PI / 2)) * (1 - release) ** 2
    press.frame.style.setProperty('--pressure', strength.toFixed(3))
    surface?.draw(strength)
    if (age < 110 || press.release) frameId = requestAnimationFrame(animate)
  }

  function start(event: PointerEvent) {
    if (!event.isPrimary || event.button) return
    cancelledLink = null
    if (event.ctrlKey || event.shiftKey || event.metaKey || event.altKey) return
    if (!(event.target instanceof Element) || motion.matches) return
    const link = event.target.closest('a')
    const frame = link?.querySelector<HTMLElement>('[data-fabric]')
    if (!link || !frame) return
    const box = frame.getBoundingClientRect()
    if (!box.width || !box.height) return
    const onImage = frame.contains(event.target)
    const x = onImage ? (event.clientX - box.x) / box.width : .5
    const y = onImage ? (event.clientY - box.y) / box.height : .6
    clearFold()
    clearTimeout(pending)
    press = { link, frame, id: event.pointerId, start: performance.now(), release: 0,
      x: event.clientX, y: event.clientY }
    frame.style.setProperty('--pin', (100 * x) + '% ' + (100 * y) + '%')
    frame.dataset.fold = 'css'
    try {
      if (surface?.attach(frame, x, y)) frame.dataset.fold = 'mesh'
    } catch (error) {
      console.warn('[pressFabric.ts > start] Trame de secours pour le coupon', link.pathname, error)
      surface?.detach()
    }
    animate()
  }

  function finish(event: PointerEvent) {
    if (!press || event.pointerId !== press.id || press.release) return
    if (event.type === 'pointermove' && Math.hypot(event.clientX - press.x, event.clientY - press.y) < 9) return
    if (event.type !== 'pointerup') cancelledLink = press.link
    press.release = cancelledLink ? performance.now() : Math.max(press.start + 92, performance.now())
    cancelAnimationFrame(frameId)
    animate()
  }

  function click(event: MouseEvent) {
    if (!event.detail || event.defaultPrevented || event.ctrlKey || event.shiftKey || event.metaKey || event.altKey) return
    const link = event.target instanceof Element && event.target.closest('a')
    if (!link) return
    if (link === cancelledLink) {
      event.preventDefault()
      cancelledLink = null
      return
    }
    if (!press || link !== press.link) return
    // Un toucher très court laisse le temps au pli de se former. Entrée et les clics modifiés restent natifs.
    const delay = press.start + 158 - performance.now()
    if (delay <= 0) return
    event.preventDefault()
    pending = window.setTimeout(() => { if (link.isConnected) link.click() }, delay)
  }

  function reset() {
    clearTimeout(pending)
    clearFold()
    surface?.dispose()
    surface = undefined
  }

  const proximity = new IntersectionObserver(entries => {
    if (entries[0].isIntersecting) void prepare()
  }, { rootMargin: '100px' })
  proximity.observe(track)
  motion.addEventListener('change', () => { if (motion.matches) reset(); else void prepare() }, { signal })
  track.addEventListener('pointerdown', start, { passive: true, signal })
  window.addEventListener('pointermove', finish, { passive: true, signal })
  window.addEventListener('pointerup', finish, { passive: true, signal })
  window.addEventListener('pointercancel', finish, { passive: true, signal })
  window.addEventListener('blur', clearFold, { signal })
  track.addEventListener('click', click, { capture: true, signal })
  return () => {
    events.abort()
    proximity.disconnect()
    reset()
  }
}
