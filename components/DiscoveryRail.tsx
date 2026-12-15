'use client'

import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import Link from 'next/link'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { discoveryCards } from '@/data/discovery'
import Illustration from './ui/Illustration'
import styles from './DiscoveryRail.module.css'

function getSnapOffsets(track: HTMLUListElement) {
  const firstItem = track.firstElementChild
  if (!firstItem) return []
  const origin = firstItem.getBoundingClientRect().left
  return Array.from(track.children, item => item.getBoundingClientRect().left - origin)
}

function getCardHref(target: EventTarget | null) {
  return target instanceof Element ? target.closest('a')?.getAttribute('href') ?? null : null
}

export default function DiscoveryRail() {
  const trackRef = useRef<HTMLUListElement>(null)
  const [canGoBack, setCanGoBack] = useState(false)
  const [canGoForward, setCanGoForward] = useState(false)
  const [pointerHref, setPointerHref] = useState<string | null>(null)
  const [focusHref, setFocusHref] = useState<string | null>(null)
  const [snappedHref, setSnappedHref] = useState<string | null>(null)
  const activeHref = pointerHref ?? focusHref ?? snappedHref

  useEffect(() => {
    const track = trackRef.current
    if (!track) {
      console.error('[DiscoveryRail.tsx > observeTrack] Liste des fiches introuvable ; valeur reçue :', track)
      return
    }

    const touchLayout = window.matchMedia('(hover: none), (pointer: coarse), (max-width: 40rem)')
    function updateTrack() {
      if (!track) return
      // Le défilement peut se terminer sur une fraction de pixel selon le zoom.
      const maxScroll = track.scrollWidth - track.clientWidth
      const left = track.scrollLeft
      setCanGoBack(left > 1)
      setCanGoForward(left < maxScroll - 1)
      if (!touchLayout.matches) {
        setSnappedHref(null)
        return
      }

      const offsets = getSnapOffsets(track)
      // La dernière fiche peut être entièrement visible avant que son bord atteigne le point d’accrochage.
      const index = maxScroll > 1 && left >= maxScroll - 1 ? offsets.length - 1 : offsets.reduce(
        (closest, offset, i) => Math.abs(offset - left) < Math.abs(offsets[closest] - left) ? i : closest, 0,
      )
      setSnappedHref(discoveryCards[index]?.href ?? null)
    }

    updateTrack()
    track.addEventListener('scroll', updateTrack, { passive: true })
    const observer = new ResizeObserver(updateTrack)
    observer.observe(track)
    if (track.firstElementChild) observer.observe(track.firstElementChild)
    touchLayout.addEventListener('change', updateTrack)
    return () => {
      track.removeEventListener('scroll', updateTrack)
      observer.disconnect()
      touchLayout.removeEventListener('change', updateTrack)
    }
  }, [])

  function moveTrack(direction: 'previous' | 'next') {
    const track = trackRef.current
    const positions = track ? getSnapOffsets(track) : []
    if (!track || !positions.length) {
      console.error('[DiscoveryRail.tsx > moveTrack] Défilement sans fiche ; direction reçue :', direction)
      return
    }

    const forward = direction === 'next'
    const target = forward
      ? positions.find(left => left > track.scrollLeft + 1)
      : positions.reverse().find(left => left < track.scrollLeft - 1)
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    track.scrollTo({ left: target ?? (forward ? track.scrollWidth : 0), behavior: reduceMotion ? 'auto' : 'smooth' })
  }

  function handleTrackKey(event: KeyboardEvent<HTMLUListElement>) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    event.preventDefault()
    setPointerHref(null)
    const forward = event.key === 'ArrowRight'
    const activeLink = event.target instanceof Element ? event.target.closest('a') : null
    if (!activeLink) {
      moveTrack(forward ? 'next' : 'previous')
      return
    }
    // Garder le lien actif à l’écran pour que la touche Entrée ouvre bien la fiche visible.
    setFocusHref(activeLink.getAttribute('href'))
    const item = activeLink.closest('li')
    const adjacent = forward ? item?.nextElementSibling : item?.previousElementSibling
    adjacent?.querySelector('a')?.focus()
  }

  return (
    <section className={styles.section} aria-labelledby="titre-exploration">
      <div className={styles.heading}>
        <h2 id="titre-exploration">Explorer l’atelier</h2>
        {(canGoBack || canGoForward) && (
          <div className={styles.controls}>
            <button type="button" aria-label="Fiche précédente" aria-controls="fiches-atelier" disabled={!canGoBack} onClick={() => moveTrack('previous')}>
              <ArrowLeft aria-hidden="true" size={18} />
            </button>
            <button type="button" aria-label="Fiche suivante" aria-controls="fiches-atelier" disabled={!canGoForward} onClick={() => moveTrack('next')}>
              <ArrowRight aria-hidden="true" size={18} />
            </button>
          </div>
        )}
      </div>
      <ul className={styles.track} id="fiches-atelier" aria-label="Fiches de l’atelier" ref={trackRef} tabIndex={0}
        onKeyDown={handleTrackKey}
        onFocus={event => {
          if (event.target.matches(':focus-visible')) {
            setPointerHref(null)
            setFocusHref(getCardHref(event.target))
          }
        }}
        onBlur={() => setFocusHref(null)}
        onPointerMove={event => {
          if (event.pointerType === 'mouse' || event.pointerType === 'pen') setPointerHref(getCardHref(event.target))
        }}
        onPointerDown={event => {
          if (event.button !== 0) return
          setFocusHref(null)
          setPointerHref(getCardHref(event.target))
        }}
        onPointerUp={event => {
          if (event.pointerType !== 'mouse') setPointerHref(null)
        }}
        onPointerCancel={() => setPointerHref(null)}
        onPointerLeave={() => setPointerHref(null)}
      >
        {discoveryCards.map(card => (
          <li className={styles.item} key={card.href} data-emphasis={activeHref ? (card.href === activeHref ? 'active' : 'quiet') : undefined}>
            <Link href={card.href} className={styles.card}>
              <div className={styles.picture}>
                <Illustration src={card.image} alt={card.imageAlt} sizes="(min-width: 1000px) 20rem, (min-width: 640px) 36vw, 78vw" />
              </div>
              <span className={styles.category}>{card.category}</span>
              <span className={styles.cardTitle}>{card.title}</span>
            </Link>
          </li>
        ))}
      </ul>
      <div className={styles.collections}>
        <Link id="cours" href="/cours">Découvrir les cours <ArrowRight aria-hidden="true" size={16} /></Link>
        <Link id="blog" href="/blog">Tous les articles <ArrowRight aria-hidden="true" size={16} /></Link>
      </div>
    </section>
  )
}
