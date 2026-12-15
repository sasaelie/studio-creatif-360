import { height, type Grip } from './clothPhysics'

function pointAt(event: PointerEvent, element: HTMLElement) {
  const box = element.getBoundingClientRect()
  const x = (event.clientX - box.left) / box.width - .5
  const y = (.5 - (event.clientY - box.top) / box.height) * height
  const angle = 4 * Math.PI / 180
  return { x: x * Math.cos(angle) + y * Math.sin(angle), y: y * Math.cos(angle) - x * Math.sin(angle) }
}

export function listenToCloth(link: HTMLAnchorElement, change: (grip: Grip | null) => void) {
  const events = new AbortController()
  const options = { signal: events.signal }
  let held: { id: number, x: number, y: number, start: number } | null = null
  let suppressClick = false
  let pressedAt = 0
  let pendingClick = 0

  function release(cancelled: boolean) {
    if (!held) return
    const { id, start } = held
    held = null
    suppressClick ||= cancelled || performance.now() - start > 450
    if (link.hasPointerCapture(id)) link.releasePointerCapture(id)
    change(null)
  }

  link.addEventListener('pointerdown', event => {
    if (event.button !== 0 || !event.isPrimary || held || event.ctrlKey || event.metaKey || event.shiftKey) return
    suppressClick = false
    const at = pointAt(event, link)
    window.clearTimeout(pendingClick)
    pressedAt = performance.now()
    held = { ...at, id: event.pointerId, start: pressedAt }
    link.setPointerCapture(event.pointerId)
    change({ kind: 'press', ...at, dx: 0, dy: 0 })
  }, options)

  link.addEventListener('pointermove', event => {
    if (!event.isPrimary) return
    if (!held) {
      if (event.pointerType !== 'mouse' || event.buttons) return
      const { x, y } = pointAt(event, link)
      change({ kind: 'hover', x: Math.sign(x) * .5, y: Math.sign(y) * height / 2, dx: 0, dy: 0 })
      return
    }
    if (event.pointerId !== held.id) return
    const at = pointAt(event, link)
    const x = at.x - held.x, y = at.y - held.y
    const distance = Math.hypot(x, y)
    if (!suppressClick && distance * link.offsetWidth < 7) return
    suppressClick = true
    // Le freinage évite de perdre le coupon quand le doigt dépasse le plateau.
    const limit = .35 * Math.tanh(distance / .35) / Math.max(distance, .0001)
    change({ kind: 'drag', x: held.x, y: held.y, dx: x * limit, dy: y * limit })
  }, options)

  link.addEventListener('pointerleave', () => { if (!held) change(null) }, options)
  link.addEventListener('pointerup', event => { if (held?.id === event.pointerId) release(false) }, options)
  for (const name of ['pointercancel', 'lostpointercapture'] as const) {
    link.addEventListener(name, event => { if (event.pointerId === held?.id) release(true) }, options)
  }
  window.addEventListener('blur', () => release(true), options)
  link.addEventListener('click', event => {
    // Entrée et les activations des lecteurs d'écran restent des liens HTML ordinaires.
    if (event.detail === 0 || event.ctrlKey || event.shiftKey || event.metaKey || event.altKey) return
    const remaining = pressedAt + 95 - performance.now()
    if (suppressClick || remaining > 0) event.preventDefault()
    if (!suppressClick && remaining > 0) {
      // L'appui le plus bref doit rester visible avant de changer de page.
      pendingClick = window.setTimeout(() => link.click(), remaining)
    }
    suppressClick = false
  }, { ...options, capture: true })

  return () => {
    window.clearTimeout(pendingClick)
    events.abort()
    release(true)
  }
}
