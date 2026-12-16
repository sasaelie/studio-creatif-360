'use client'

import { useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react'
import Link from 'next/link'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { listenToFabric } from './textile/pressFabric'
import { discoveryCards, openingProject } from '@/data/discovery'
import Illustration from './ui/Illustration'
import styles from './DiscoveryRail.module.css'

const startIndex = Math.max(0, discoveryCards.findIndex(card => card.href === openingProject))

function getSnapOffsets(track: HTMLUListElement) {
  const firstItem = track.firstElementChild
  if (!firstItem) return []
  const origin = firstItem.getBoundingClientRect().left
  return Array.from(track.children, item => item.getBoundingClientRect().left - origin)
}

function centerCard(track: HTMLUListElement, index: number, animate = false) {
  const offset = getSnapOffsets(track)[index]
  if (offset === undefined) {
    console.error('[DiscoveryRail.tsx > centerCard] Fiche introuvable pour la position reçue :', index)
    return
  }
  const smooth = animate && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  track.scrollTo({ left: offset, behavior: smooth ? 'smooth' : 'instant' })
}

export default function DiscoveryRail() {
  const trackRef = useRef<HTMLUListElement>(null)
  const [selected, setSelected] = useState(startIndex)

  useLayoutEffect(() => {
    const track = trackRef.current
    if (!track) {
      console.error('[DiscoveryRail.tsx > observeTrack] Liste des fiches introuvable ; valeur reçue :', track)
      return
    }

    function updateTrack() {
      if (!track) return
      const offsets = getSnapOffsets(track)
      const left = track.scrollLeft
      setSelected(offsets.reduce((nearest, offset, i) =>
        Math.abs(offset - left) < Math.abs(offsets[nearest] - left) ? i : nearest, 0))
    }

    // Avant l'hydratation, le CSS place la même fiche au centre sans bloquer la page.
    track.removeAttribute('data-initial')
    centerCard(track, startIndex)
    updateTrack()
    track.addEventListener('scroll', updateTrack, { passive: true })
    const stopFabric = listenToFabric(track)
    const observer = new ResizeObserver(updateTrack)
    observer.observe(track)
    if (track.firstElementChild) observer.observe(track.firstElementChild)
    return () => {
      track.removeEventListener('scroll', updateTrack)
      stopFabric()
      observer.disconnect()
    }
  }, [])

  function moveTrack(direction: 'previous' | 'next') {
    const track = trackRef.current
    if (!track) {
      console.error('[DiscoveryRail.tsx > moveTrack] Liste absente pour la direction reçue :', direction)
      return
    }
    const index = selected + (direction === 'next' ? 1 : -1)
    if (discoveryCards[index]) centerCard(track, index, true)
  }

  function handleTrackKey(event: KeyboardEvent<HTMLUListElement>) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    event.preventDefault()
    const forward = event.key === 'ArrowRight'
    const activeLink = event.target instanceof Element ? event.target.closest('a') : null
    if (!activeLink) {
      moveTrack(forward ? 'next' : 'previous')
      return
    }
    // Garder le lien actif à l’écran pour que la touche Entrée ouvre bien la fiche visible.
    const item = activeLink.closest('li')
    const adjacent = forward ? item?.nextElementSibling : item?.previousElementSibling
    adjacent?.querySelector('a')?.focus()
  }

  return (
    <section className={styles.section} aria-labelledby="titre-exploration" data-parallax="coupons">
      <h2 id="titre-exploration" className="sr-only">Explorer l’atelier</h2>
      <div className={styles.gallery}>
        <div className={styles.controls}>
          <button type="button" aria-label="Fiche précédente" aria-controls="fiches-atelier" disabled={selected === 0} onClick={() => moveTrack('previous')}>
            <ChevronLeft aria-hidden="true" size={21} strokeWidth={1.6} />
          </button>
          <button type="button" aria-label="Fiche suivante" aria-controls="fiches-atelier" disabled={selected === discoveryCards.length - 1} onClick={() => moveTrack('next')}>
            <ChevronRight aria-hidden="true" size={21} strokeWidth={1.6} />
          </button>
        </div>
        <ul className={styles.track} id="fiches-atelier" aria-label="Fiches de l’atelier" ref={trackRef} tabIndex={0}
          data-initial="" style={{ '--start': startIndex } as CSSProperties} onKeyDown={handleTrackKey}>
          {discoveryCards.map((card, index) => (
            <li className={styles.item} key={card.href} data-emphasis={index === selected ? 'active' : 'quiet'}>
              <Link draggable={false} href={card.href} className={styles.card} aria-label={card.category + ' · ' + card.title}
                onFocus={event => {
                  if (event.currentTarget.matches(':focus-visible') && trackRef.current) centerCard(trackRef.current, index)
                }}>
                <div className={styles.picture} data-fabric="">
                  <Illustration src={card.image} alt={card.imageAlt}
                    sizes="(min-width: 992px) min(19vw, 282px), (min-width: 528px) min(36vw, 282px), 64vw"
                    priority={index === startIndex} />
                </div>
                <span className={styles.caption}>
                  <span className={styles.category}>{card.category}</span>
                  <span className={styles.cardTitle}>{card.title}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <span className="sr-only" aria-live="polite" aria-atomic="true">
          Fiche {selected + 1} sur {discoveryCards.length}. {discoveryCards[selected]?.title}
        </span>
      </div>
      <nav className={styles.collections} aria-label="Collections du studio">
        <Link id="cours" href="/cours">Découvrir les cours</Link>
        <Link id="blog" href="/blog">Tous les articles</Link>
      </nav>
    </section>
  )
}
