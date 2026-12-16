type Drag = {
  id: number
  x: number
  y: number
  start: number
  initial: number
  active: boolean
}

export function createSilkGlide(track: HTMLUListElement, offsets: () => number[]) {
  const events = new AbortController()
  const { signal } = events
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let drag: Drag | undefined
  let frame = 0
  let target: number | undefined
  let lastLeft = track.scrollLeft

  function nearest() {
    const left = track.scrollLeft
    return offsets().reduce((best, x, i, stops) =>
      Math.abs(left - x) < Math.abs(left - stops[best]) ? i : best, 0)
  }

  function stop() {
    cancelAnimationFrame(frame)
    frame = 0
    target = undefined
    drag = undefined
    delete track.dataset.gliding
  }

  function moveTo(index: number, animated = true, fromDrag = false) {
    const left = offsets()[index]
    if (left === undefined) {
      console.error('[silkGlide.ts > moveTo] Fiche introuvable pour la position reçue', index)
      return
    }
    const start = track.scrollLeft
    const distance = left - start
    if (!animated || reduced.matches || Math.abs(distance) < 1) {
      stop()
      track.scrollTo({ left, behavior: 'instant' })
      return
    }

    cancelAnimationFrame(frame)
    target = index
    // Le navigateur reprend son accrochage dès que le coupon atteint sa position.
    track.dataset.gliding = ''
    const begin = performance.now()
    const duration = fromDrag ? 600 : 820
    function step(now: number) {
      const t = Math.max(0, Math.min(1, (now - begin) / duration))
      // Un geste est déjà lancé au relâchement. Le chevron part du repos.
      const progress = fromDrag ? 1 - (1 - t) ** 3 : t * t * (3 - 2 * t)
      track.scrollLeft = start + distance * progress
      if (t < 1) frame = requestAnimationFrame(step)
      else stop()
    }
    frame = requestAnimationFrame(step)
  }

  function startDrag(event: PointerEvent) {
    if (!event.isPrimary || event.button || reduced.matches || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
    if (frame) {
      cancelAnimationFrame(frame)
      frame = 0
      target = undefined
    }
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY,
      start: track.scrollLeft, initial: nearest(), active: false }
  }

  function follow(event: PointerEvent) {
    if (!drag || drag.id !== event.pointerId) return
    const dx = drag.x - event.clientX
    if (!drag.active) {
      const dy = drag.y - event.clientY
      if (Math.hypot(dx, dy) < 9) return
      if (Math.abs(dy) >= Math.abs(dx)) return stop()
      drag.active = true
      track.dataset.gliding = ''
    }
    track.scrollLeft = drag.start + dx
  }

  function release(event: PointerEvent) {
    if (!drag || drag.id !== event.pointerId) return
    const { initial, active, start } = drag
    drag = undefined
    if (!active && !track.hasAttribute('data-gliding')) return
    const delta = track.scrollLeft - start
    if (event.type === 'pointercancel') return moveTo(initial, true, true)
    let index = nearest()
    // Un balayage court et volontaire suffit, même sans un grand élan du pouce.
    if (active && index === initial && Math.abs(delta) > 42) {
      index = Math.max(0, Math.min(track.children.length - 1, initial + Math.sign(delta)))
    }
    moveTo(index, true, true)
  }

  function reflect() {
    const left = track.scrollLeft
    if (left !== lastLeft && !reduced.matches) {
      const side = left > lastLeft ? 'next' : 'previous'
      if (track.dataset.sheen !== side) track.dataset.sheen = side
    }
    lastLeft = left
  }

  track.dataset.silk = ''
  track.addEventListener('pointerdown', startDrag, { passive: true, signal })
  window.addEventListener('pointermove', follow, { passive: true, signal })
  window.addEventListener('pointerup', release, { passive: true, signal })
  window.addEventListener('pointercancel', release, { passive: true, signal })
  track.addEventListener('scroll', reflect, { passive: true, signal })
  track.addEventListener('wheel', stop, { passive: true, signal })
  track.addEventListener('keydown', event => {
    // Les flèches sur la rangée s’enchaînent depuis la destination du glissement en cours.
    const horizontal = event.key === 'ArrowLeft' || event.key === 'ArrowRight'
    if (horizontal && event.target === track && !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey) return
    stop()
  }, { signal })
  window.addEventListener('blur', stop, { signal })
  window.addEventListener('resize', stop, { signal })
  reduced.addEventListener('change', () => { stop(); delete track.dataset.sheen }, { signal })
  return {
    nearest,
    moveTo,
    moveBy(direction: number) {
      const next = (target ?? nearest()) + direction
      if (track.children[next]) moveTo(next)
    },
    dispose() {
      events.abort()
      stop()
      delete track.dataset.silk
      delete track.dataset.sheen
    },
  }
}
