'use client'

import { useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react'
import Link from 'next/link'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { listenToFabric } from './textile/pressFabric'
import { createSilkGlide } from './textile/silkGlide'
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

export default function DiscoveryRail() {
  const glideRef = useRef<ReturnType<typeof createSilkGlide> | null>(null)
  const trackRef = useRef<HTMLUListElement>(null)
  const [selected, setSelected] = useState(startIndex)

  useLayoutEffect(() => {
    const track = trackRef.current
    if (!track) {
      console.error('[DiscoveryRail.tsx > observeTrack] Liste des fiches introuvable ; valeur reçue :', track)
      return
    }

    // Avant l'hydratation, le CSS place la même fiche au centre sans bloquer la page.
    track.removeAttribute('data-initial')
    // Un défilement change la position de la rangée, jamais l’écart entre ses coupons.
    let stops = getSnapOffsets(track)
    const glide = createSilkGlide(track, () => stops)
    const captions = track.querySelectorAll<HTMLElement>('[data-caption]')
    function updateTrack() {
      if (!track) return
      const index = glide.nearest()
      // La légende reste dans son lien et ne passe jamais sous les commandes fixes.
      const caption = captions[index]
      if (caption) caption.style.setProperty('--caption-shift', (track.scrollLeft - stops[index]) + 'px')
      setSelected(index)
    }
    glideRef.current = glide
    glide.moveTo(startIndex, false)
    updateTrack()
    track.addEventListener('scroll', updateTrack, { passive: true })
    const stopFabric = listenToFabric(track)
    const observer = new ResizeObserver(() => {
      stops = getSnapOffsets(track)
      updateTrack()
    })
    observer.observe(track)
    if (track.firstElementChild) observer.observe(track.firstElementChild)
    return () => {
      track.removeEventListener('scroll', updateTrack)
      glide.dispose()
      glideRef.current = null
      stopFabric()
      observer.disconnect()
    }
  }, [])

  function moveTrack(direction: 'previous' | 'next') {
    if (!glideRef.current) {
      console.error('[DiscoveryRail.tsx > moveTrack] Glissement indisponible pour la direction reçue', direction)
      return
    }
    glideRef.current.moveBy(direction === 'next' ? 1 : -1)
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
          <button className={styles.control} type="button" aria-label="Fiche précédente" aria-controls="fiches-atelier" disabled={selected === 0} onClick={() => moveTrack('previous')}>
            <ChevronLeft aria-hidden="true" size={21} strokeWidth={1.6} />
          </button>
          <button className={styles.control} type="button" aria-label="Fiche suivante" aria-controls="fiches-atelier" disabled={selected === discoveryCards.length - 1} onClick={() => moveTrack('next')}>
            <ChevronRight aria-hidden="true" size={21} strokeWidth={1.6} />
          </button>
        </div>
        <ul className={styles.track} id="fiches-atelier" aria-label="Fiches de l’atelier" ref={trackRef} tabIndex={0}
          data-initial="" style={{ '--start': startIndex } as CSSProperties} onKeyDown={handleTrackKey}>
          {discoveryCards.map((card, index) => (
            <li className={styles.item} key={card.href} data-emphasis={index === selected ? 'active' : 'quiet'}>
              <Link draggable={false} href={card.href} className={styles.card} aria-label={card.category + ' · ' + card.title}
                onFocus={event => {
                  if (event.currentTarget.matches(':focus-visible')) glideRef.current?.moveTo(index, false)
                }}>
                <div className={styles.picture} data-fabric="">
                  <Illustration src={card.image} alt={card.imageAlt}
                    sizes="(min-width: 992px) min(19vw, 282px), (min-width: 528px) min(36vw, 282px), 64vw"
                    priority={index === startIndex} />
                  <span className={styles.sheen} aria-hidden="true" />
                </div>
                <span className={styles.caption} data-caption="">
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
        <Link className={styles.collection} id="cours" href="/cours">Découvrir les cours</Link>
        <Link className={styles.collection} id="blog" href="/blog">Tous les articles</Link>
      </nav>
    </section>
  )
}
