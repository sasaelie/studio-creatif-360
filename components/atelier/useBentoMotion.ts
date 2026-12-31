import { useEffect, type RefObject } from 'react'

const clamp = (n: number) => Math.min(1, Math.max(0, n))

function animateCoupon(card: HTMLElement, index: number) {
  // Le coupon pleine largeur garde ses bords lisibles lorsque le relief s’accentue.
  const amplitude = card.dataset.bento === 'ateliers' ? .42 : 1
  let start = 0
  let end = 0
  let entered = false
  let pointing = false
  let depth = 0

  function tilt(x: number, y: number) {
    card.style.setProperty('--rx', (x * amplitude).toFixed(2) + 'deg')
    card.style.setProperty('--ry', (y * amplitude).toFixed(2) + 'deg')
  }
  function restingTilt() {
    const lift = card.hasAttribute('data-playing') ? 1 : 0
    tilt(depth * 4 + lift * 2, (index % 2 ? 1 : -1) * (depth * 2 + lift * 3))
  }
  function stop() {
    window.clearTimeout(start)
    window.clearTimeout(end)
    card.removeAttribute('data-playing')
    entered = false
  }
  function play() {
    window.clearTimeout(start)
    if (card.hasAttribute('data-playing')) return
    card.setAttribute('data-playing', '')
    if (!pointing) restingTilt()
    end = window.setTimeout(() => {
      card.removeAttribute('data-playing')
      if (!pointing) restingTilt()
    }, 4400)
  }
  function aim(event: PointerEvent) {
    if (event.pointerType !== 'mouse') return
    const rect = card.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    pointing = true
    tilt((.5 - clamp((event.clientY - rect.top) / rect.height)) * 14,
      (clamp((event.clientX - rect.left) / rect.width) - .5) * 16)
  }
  function enter(event: PointerEvent) {
    if (event.pointerType === 'mouse') play()
    aim(event)
  }
  function leave() {
    pointing = false
    restingTilt()
  }
  function focus() {
    if (card.matches(':focus-visible')) play()
  }
  card.addEventListener('pointerenter', enter)
  card.addEventListener('pointermove', aim, { passive: true })
  card.addEventListener('pointerleave', leave)
  card.addEventListener('pointercancel', leave)
  card.addEventListener('focus', focus)
  return {
    render(rect: DOMRect, height: number) {
      if (rect.top >= height || rect.bottom <= 0) {
        if (entered || card.hasAttribute('data-playing')) stop()
        return
      }
      const fraction = Math.min(height - rect.top, rect.bottom) / Math.max(1, Math.min(height, rect.height))
      // L'entrée se rejoue au retour dans la page, jamais en boucle pendant la lecture.
      if (!entered && fraction > .58) {
        entered = true
        start = window.setTimeout(play, 210 + index * 540)
      }
      depth = clamp((rect.top + rect.height / 2) / height) * 2 - 1
      card.style.setProperty('--profondeur', depth.toFixed(3))
      card.style.setProperty('--entree', clamp(1 - fraction).toFixed(3))
      if (!pointing) restingTilt()
    },
    destroy() {
      stop()
      card.removeEventListener('pointerenter', enter)
      card.removeEventListener('pointermove', aim)
      card.removeEventListener('pointerleave', leave)
      card.removeEventListener('pointercancel', leave)
      card.removeEventListener('focus', focus)
      for (const name of ['--profondeur', '--entree', '--rx', '--ry']) card.style.removeProperty(name)
    },
  }
}

export function useBentoMotion(ref: RefObject<HTMLElement>) {
  useEffect(() => {
    const node = ref.current
    const hero = node?.previousElementSibling
    const links = Array.from(node?.querySelectorAll<HTMLAnchorElement>('a[data-bento]') ?? [])
    if (!node || !(hero instanceof HTMLElement) || !links.length) {
      console.error('[useBentoMotion.ts > useBentoMotion] Accueil incomplet, coupons reçus', links.length)
      return
    }
    const media = matchMedia('(prefers-reduced-motion: no-preference) and (forced-colors: none)')
    let frame = 0
    let controls: ReturnType<typeof animateCoupon>[] = []
    function draw() {
      frame = 0
      if (!(hero instanceof HTMLElement)) return
      const rect = hero.getBoundingClientRect()
      const positions = links.map(link => link.getBoundingClientRect())
      const progress = clamp(-rect.top / Math.max(1, rect.height * .8))
      hero.style.setProperty('--avance', progress.toFixed(3))
      controls.forEach((card, i) => card.render(positions[i], window.innerHeight))
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(draw)
    }
    function clear() {
      cancelAnimationFrame(frame)
      frame = 0
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      window.removeEventListener('pageshow', schedule)
      controls.forEach(control => control.destroy())
      controls = []
      if (hero instanceof HTMLElement) hero.style.removeProperty('--avance')
    }
    function configure() {
      clear()
      if (!media.matches) return
      controls = links.map(animateCoupon)
      window.addEventListener('scroll', schedule, { passive: true })
      window.addEventListener('resize', schedule)
      window.addEventListener('pageshow', schedule)
      schedule()
    }
    configure()
    media.addEventListener('change', configure)
    return () => {
      media.removeEventListener('change', configure)
      clear()
    }
  }, [ref])
}
