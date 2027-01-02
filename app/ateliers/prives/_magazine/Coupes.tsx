'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { ChevronLeft, ChevronRight, Maximize2, X } from 'lucide-react'
import type { Coupe } from './Edition'
import styles from './Coupes.module.css'

export default function Coupes({ coupes, titre, debut }: { coupes: Coupe[]; titre: string; debut: number }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [ready, setReady] = useState(false)
  const [index, setIndex] = useState<number | null>(null)
  const start = useRef<{ x: number; y: number } | null>(null)
  const active = index === null ? null : coupes[index]

  useEffect(() => { setReady(true) }, [])
  useEffect(() => {
    if (active && !dialog.current?.open) dialog.current?.showModal()
  }, [active])

  function navigate(step: number) {
    setIndex(i => i === null ? null : (i + step + coupes.length) % coupes.length)
  }

  return <>
    <div className={styles.spread}>
      {coupes.slice(debut).map(({ titre, src, alt, width, height }, i) =>
        <figure key={src} data-look="">
          <div className={styles.frame}>
            <div className={styles.garment}>
              <Image src={src} alt={alt} unoptimized width={width} height={height} />
            </div>
            {ready && <button type="button" aria-label={'Agrandir · ' + titre} aria-haspopup="dialog"
              onClick={event => {
                event.currentTarget.focus({ preventScroll: true })
                setIndex(i + debut)
              }}>
              <Maximize2 size={18} aria-hidden="true" />
            </button>}
          </div>
          <figcaption>{titre}</figcaption>
        </figure>)}
    </div>
    <dialog ref={dialog} className={styles.viewer} aria-label={titre}
      onClose={() => setIndex(null)}
      onKeyDown={event => {
        if (event.key === 'ArrowLeft') navigate(-1)
        if (event.key === 'ArrowRight') navigate(1)
      }}>
      {active && <>
        <div className={styles.controls}>
          <span>{(index ?? 0) + 1} / {coupes.length}</span>
          <button type="button" aria-label="Fermer la photo" onClick={() => dialog.current?.close()}><X /></button>
        </div>
        <div className={styles.photo}
          onTouchStart={event => {
            const touch = event.touches[0]
            start.current = event.touches.length === 1 ? { x: touch.clientX, y: touch.clientY } : null
          }}
          onTouchCancel={() => { start.current = null }}
          onTouchEnd={event => {
            if (!start.current) return
            const touch = event.changedTouches[0]
            const dx = touch.clientX - start.current.x
            const dy = touch.clientY - start.current.y
            if (Math.abs(dx) > Math.max(50, Math.abs(dy) * 2)) navigate(dx > 0 ? -1 : 1)
            start.current = null
          }}>
          <Image key={active.src} src={active.src} alt={active.alt} unoptimized loading="eager"
            width={active.width} height={active.height} />
        </div>
        <div className={styles.caption}>
          <button type="button" aria-label="Coupe précédente" onClick={() => navigate(-1)}><ChevronLeft /></button>
          <div aria-live="polite" aria-atomic="true">
            <h3>{active.titre}</h3>
            <p>{active.detail}</p>
          </div>
          <button type="button" aria-label="Coupe suivante" onClick={() => navigate(1)}><ChevronRight /></button>
        </div>
      </>}
    </dialog>
  </>
}
