import type { createSurface } from './fabricSurface'

type Press = {
  link: HTMLAnchorElement
  frame: HTMLElement
  id: number
  x: number
  y: number
  start: number
  release: number
  droppedAt?: number
}

const riseMs = 165
const relaxMs = 510
// Garder la vitesse du geste et suspendre le tissu si la page suivante tarde à apparaître.
const fullFallMs = 900
const openAfterMs = fullFallMs * .40
const lastVisibleProgress = .45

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
    delete press.frame.dataset.dropping
    press.frame.style.removeProperty('--fall-duration')
    press.frame.style.removeProperty('--pressure')
    press.frame.style.removeProperty('--pin')
    press = null
  }

  function animate() {
    if (!press) return
    const now = performance.now()
    const age = now - press.start
    const release = press.release ? Math.min(1, Math.max(0, now - press.release) / relaxMs) : 0
    const { droppedAt } = press
    const progress = droppedAt === undefined ? 0 : Math.min(lastVisibleProgress, (now - droppedAt) / fullFallMs)
    if (droppedAt === undefined && release >= 1) return clearFold()
    const lift = .36 + .64 * Math.sin(Math.min(1, age / riseMs) * Math.PI / 2)
    const strength = lift * (.5 + .5 * Math.cos(Math.PI * release))
    press.frame.style.setProperty('--pressure', strength.toFixed(3))
    surface?.draw(strength, progress)
    const moving = droppedAt === undefined ? age < riseMs || press.release > 0 : progress < lastVisibleProgress
    if (moving) frameId = requestAnimationFrame(animate)
  }

  function start(event: PointerEvent) {
    if (!event.isPrimary || event.button) return
    cancelledLink = null
    if (event.ctrlKey || event.shiftKey || event.metaKey || event.altKey) return
    if (!(event.target instanceof Element)) return
    const link = event.target.closest('a')
    const frame = link?.querySelector<HTMLElement>('[data-fabric]')
    if (!link || !frame) return
    const box = frame.getBoundingClientRect()
    if (!box.width || !box.height) return
    clearFold()
    press = { link, frame, id: event.pointerId, start: performance.now(), release: 0,
      x: event.clientX, y: event.clientY }
    // Même sans animation il faut distinguer un clic d’un déplacement.
    if (motion.matches) return
    const onImage = frame.contains(event.target)
    const x = onImage ? (event.clientX - box.x) / box.width : .5
    const y = onImage ? (event.clientY - box.y) / box.height : .6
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
    if (motion.matches) return clearFold()
    press.release = cancelledLink ? performance.now() : Math.max(press.start + riseMs, performance.now())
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
    if (!press || link !== press.link || motion.matches) return
    // Seul le clic confirmé libère le tissu. Un balayage n’entraîne jamais la fiche vers le bas.
    event.preventDefault()
    press.droppedAt = performance.now()
    press.frame.style.setProperty('--fall-duration', fullFallMs * lastVisibleProgress + 'ms')
    press.frame.dataset.dropping = ''
    cancelAnimationFrame(frameId)
    animate()
    pending = window.setTimeout(openCoupon, openAfterMs)
  }

  function openCoupon() {
    const link = press?.link
    clearTimeout(pending)
    pending = 0
    // Le clic synthétique conserve la navigation Next et ne redéclenche pas la chute.
    if (link?.isConnected) link.click()
  }

  function cancelPending() {
    clearTimeout(pending)
    pending = 0
    if (press?.droppedAt !== undefined) clearFold()
  }

  function reset() {
    cancelPending()
    clearFold()
    surface?.dispose()
    surface = undefined
  }

  const proximity = new IntersectionObserver(entries => {
    if (entries[0].isIntersecting) void prepare()
  }, { rootMargin: '100px' })
  proximity.observe(track)
  motion.addEventListener('change', () => {
    if (!motion.matches) return void prepare()
    if (pending) openCoupon()
    reset()
  }, { signal })
  track.addEventListener('pointerdown', start, { passive: true, signal })
  window.addEventListener('pointermove', finish, { passive: true, signal })
  window.addEventListener('pointerup', finish, { passive: true, signal })
  window.addEventListener('pointercancel', finish, { passive: true, signal })
  // Une autre intention doit pouvoir interrompre l’ouverture pendant le retour du tissu.
  window.addEventListener('pointerdown', cancelPending, { capture: true, passive: true, signal })
  window.addEventListener('wheel', cancelPending, { passive: true, signal })
  window.addEventListener('keydown', cancelPending, { signal })
  window.addEventListener('blur', () => { cancelPending(); clearFold() }, { signal })
  window.addEventListener('pagehide', () => { cancelPending(); clearFold() }, { signal })
  track.addEventListener('click', click, { capture: true, signal })
  return () => {
    events.abort()
    proximity.disconnect()
    reset()
  }
}
