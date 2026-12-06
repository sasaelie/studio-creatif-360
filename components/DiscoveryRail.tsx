'use client'

import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import Link from 'next/link'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { discoveryCards } from '@/data/discovery'
import Illustration from './ui/Illustration'
import styles from './DiscoveryRail.module.css'

export default function DiscoveryRail() {
  const trackRef = useRef<HTMLUListElement>(null)
  const [canGoBack, setCanGoBack] = useState(false)
  const [canGoForward, setCanGoForward] = useState(false)

  useEffect(() => {
    const track = trackRef.current
    if (!track) {
      console.error('[DiscoveryRail.tsx > observeTrack] Liste des fiches introuvable ; valeur reçue :', track)
      return
    }

    function updateControls() {
      if (!track) return
      // Le défilement peut se terminer sur une fraction de pixel selon le zoom.
      setCanGoBack(track.scrollLeft > 1)
      setCanGoForward(track.scrollLeft < track.scrollWidth - track.clientWidth - 1)
    }

    updateControls()
    track.addEventListener('scroll', updateControls, { passive: true })
    window.addEventListener('resize', updateControls)
    return () => {
      track.removeEventListener('scroll', updateControls)
      window.removeEventListener('resize', updateControls)
    }
  }, [])

  function moveTrack(direction: 'previous' | 'next') {
    const track = trackRef.current
    const firstItem = track?.firstElementChild
    if (!track || !firstItem) {
      console.error('[DiscoveryRail.tsx > moveTrack] Défilement sans fiche ; direction reçue :', direction)
      return
    }

    const origin = firstItem.getBoundingClientRect().left
    const positions = Array.from(track.children, item => item.getBoundingClientRect().left - origin)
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
      <ul className={styles.track} id="fiches-atelier" aria-label="Fiches de l’atelier" ref={trackRef} tabIndex={0} onKeyDown={handleTrackKey}>
        {discoveryCards.map(card => (
          <li className={styles.item} key={card.href}>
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
