'use client'

import { useEffect } from 'react'
import { usePathname } from 'next/navigation'

function trackDepth(root: HTMLElement) {
  const satin = root.querySelector<HTMLElement>('[data-parallax="satin"]')
  const coupons = root.querySelector<HTMLElement>('[data-parallax="coupons"]')
  const storySatin = root.querySelector<HTMLElement>('[data-parallax="story"]')
  if (!satin && !coupons && !storySatin) return

  let frame = 0
  function draw() {
    frame = 0
    // Les parents restent immobiles. Mesurer une couche déjà décalée provoquerait des oscillations.
    const top = satin?.parentElement?.getBoundingClientRect()
    const story = storySatin?.parentElement?.getBoundingClientRect()
    const height = window.innerHeight
    if (top && top.bottom > 0) {
      const distance = Math.max(0, -top.top)
      const drift = Math.min(1, distance / height)
      if (satin) satin.style.translate = `${-drift * 8}% ${drift * 12}%`
      if (coupons) {
        const stacked = top.height > 0 && coupons.offsetTop > top.height * .35
        const shift = stacked ? Math.min(24, distance * .09) : Math.min(62, distance * .22)
        coupons.style.translate = '0 ' + shift.toFixed(2) + 'px'
      }
    }
    if (storySatin && story && story.bottom > -80 && story.top < height + 80) {
      const progress = (height - story.top) / (height + story.height)
      storySatin.style.translate = `${(progress - .5) * 22}% ${(.5 - progress) * 92}px`
    }
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(draw)
  }
  const sizes = new ResizeObserver(schedule)
  sizes.observe(root)
  window.addEventListener('scroll', schedule, { passive: true })
  window.addEventListener('resize', schedule)
  draw()
  return () => {
    cancelAnimationFrame(frame)
    sizes.disconnect()
    window.removeEventListener('scroll', schedule)
    window.removeEventListener('resize', schedule)
    for (const layer of [satin, coupons, storySatin]) layer?.style.removeProperty('translate')
  }
}

function revealSections(root: HTMLElement) {
  // Les titres du récit et les coupons ont déjà une chorégraphie liée au défilement.
  const targets = root.querySelectorAll<HTMLElement>('h2:not(.sr-only, [data-scene-text] h2, [data-bento] h2), #questions details, article > figure')
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue
      const element = entry.target as HTMLElement
      element.dataset.arrival = element.matches('h2') ? 'title' : 'detail'
      observer.unobserve(element)
    }
  }, { rootMargin: '0px 0px -4% 0px' })
  targets.forEach(target => observer.observe(target))
  return () => {
    observer.disconnect()
    targets.forEach(target => { delete target.dataset.arrival })
  }
}

export default function StudioMotion() {
  const path = usePathname()
  useEffect(() => {
    if (path.startsWith('/admin')) return
    const root = document.getElementById('contenu')
    if (!root || !window.IntersectionObserver || !window.ResizeObserver) {
      console.warn('[StudioMotion.tsx > StudioMotion] Mouvement indisponible sur cette page', path)
      return
    }
    const preference = matchMedia('(prefers-reduced-motion: reduce)')
    let stopDepth: (() => void) | undefined
    let stopReveals: (() => void) | undefined
    function sync() {
      stopDepth?.()
      stopReveals?.()
      if (preference.matches || !root) return
      stopDepth = trackDepth(root)
      stopReveals = revealSections(root)
    }
    sync()
    preference.addEventListener('change', sync)
    return () => {
      preference.removeEventListener('change', sync)
      stopDepth?.()
      stopReveals?.()
    }
  }, [path])
  return null
}
