import { createCloth, type Grip } from './clothPhysics'
import { listenToCloth } from './clothGestures'
import type { createRenderer } from './clothRenderer'

type Renderer = ReturnType<typeof createRenderer>

function createPiece() {
  return { cloth: createCloth(), grip: null as Grip | null, until: 0, touched: false }
}

export function animateTable(table: HTMLElement, board: HTMLDivElement, links: HTMLAnchorElement[], renderer: Renderer) {
  const pieces = links.map(createPiece)
  const step = 1000 / 60
  let frame = 0, previous = 0, remaining = 0
  let start: number | undefined
  let visible = false, measure = true, progress = .5
  let lifted = -1, focused = -1

  function wake() {
    if (!frame && visible && !document.hidden) frame = requestAnimationFrame(tick)
  }

  function tick(time: number) {
    frame = 0
    if (!visible || document.hidden) return
    if (measure) {
      const bounds = board.getBoundingClientRect()
      progress = Math.max(0, Math.min(1, (innerHeight - bounds.top) / (innerHeight + bounds.height)))
      measure = false
    }
    if (start === undefined) {
      start = time
      pieces.forEach((piece, i) => { piece.until = time + 1200 + i * 75 })
    }
    const age = Math.max(0, time - start)
    remaining += Math.min(3 * step, Math.max(0, time - previous))
    previous = time
    const steps = Math.floor(remaining / step)
    remaining -= steps * step

    // Après l'ouverture, un geste ne recalcule que la pièce touchée et celles qui retombent.
    pieces.forEach((piece, i) => {
      if (!piece.until) return
      if (time >= piece.until) {
        piece.until = 0
        if (!piece.grip) piece.cloth.settle()
      } else {
        const delay = i * 75
        const curl = piece.touched || age < delay ? 0 : Math.pow(Math.max(0, 1 - (age - delay) / 740), 2)
        for (let n = 0; n < steps; n++) piece.cloth.advance(piece.grip, curl)
        wake()
      }
      renderer.layers[i].update(piece.cloth.points)
    })
    renderer.draw(progress, lifted >= 0 ? lifted : focused)
  }

  function onGesture(i: number, grip: Grip | null) {
    const piece = pieces[i]
    if (!grip && !piece.grip) return
    piece.grip = grip
    piece.touched = true
    piece.until = performance.now() + 650
    if (grip?.kind === 'press' || grip?.kind === 'drag') {
      lifted = i
      links[i].dataset.grab = ''
    } else if (lifted === i) {
      lifted = -1
      delete links[i].dataset.grab
    }
    if (grip?.kind === 'press') {
      // Même un appui qui tient entre deux rafraîchissements doit froisser le tissu.
      piece.cloth.advance(grip, 0)
      piece.cloth.advance(grip, 0)
      renderer.layers[i].update(piece.cloth.points)
      renderer.draw(progress, i)
    }
    table.dataset.cloth = grip?.kind ?? 'ready'
    wake()
  }

  function resize() {
    renderer.resize(links)
    scroll()
  }
  function scroll() { measure = true; wake() }

  renderer.resize(links)
  pieces.forEach((piece, i) => renderer.layers[i].update(piece.cloth.points))
  renderer.draw(progress, -1)

  const events = new AbortController()
  const { signal } = events
  const stop = links.map((link, i) => {
    link.addEventListener('focus', () => {
      if (link.matches(':focus-visible')) { focused = i; wake() }
    }, { signal })
    link.addEventListener('blur', () => { focused = -1; wake() }, { signal })
    return listenToCloth(link, grip => onGesture(i, grip))
  })
  const sizeObserver = new ResizeObserver(resize)
  sizeObserver.observe(board)
  const visibility = new IntersectionObserver(entries => {
    visible = entries[0].isIntersecting
    if (visible) scroll()
  })
  visibility.observe(board)
  window.addEventListener('scroll', scroll, { passive: true, signal })
  document.addEventListener('visibilitychange', scroll, { signal })
  table.dataset.cloth = 'ready'
  return () => {
    events.abort()
    stop.forEach(disconnect => disconnect())
    cancelAnimationFrame(frame)
    sizeObserver.disconnect()
    visibility.disconnect()
    delete table.dataset.cloth
  }
}
