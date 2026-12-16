'use client'

import Link from 'next/link'
import { MoveHorizontal } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { discoveryCards, openingProject } from '@/data/discovery'
import Illustration from '@/components/ui/Illustration'
import { mountCloth } from './mountCloth'
import styles from './FabricTable.module.css'

export default function FabricTable() {
  const table = useRef<HTMLElement>(null)
  const board = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [pointed, setPointed] = useState('')
  const [focused, setFocused] = useState('')
  const selection = pointed || focused

  useEffect(() => {
    if (!table.current || !board.current || !canvas.current) {
      console.error('[FabricTable.tsx > FabricTable] Plateau introuvable, nombre de projets reçu', discoveryCards.length)
      return
    }
    return mountCloth(table.current, board.current, canvas.current)
  }, [])

  if (!discoveryCards.length) return <Link href="/blog">Découvrir le blog de couture</Link>

  return (
    <section ref={table} className={styles.table} aria-labelledby="titre-table">
      <div className={styles.board} ref={board}>
        {discoveryCards.map(project => (
          <Link className={styles.swatch} href={project.href} key={project.href} data-piece={project.href}
            aria-label={project.title} draggable={false} prefetch={false}
            onPointerEnter={() => setPointed(project.title)}
            onPointerLeave={() => setPointed('')}
            onFocus={event => setFocused(event.currentTarget.matches(':focus-visible') ? project.title : '')}
            onBlur={() => setFocused('')}>
            <div className={styles.print}>
              <Illustration src={project.image} alt={project.imageAlt}
                sizes="(min-width: 992px) min(15vw, 226px), (min-width: 528px) min(26vw, 226px), 42vw"
                priority={project.href === openingProject} />
            </div>
            <span className={styles.corner} data-grip="" aria-hidden="true" />
          </Link>
        ))}
        <canvas ref={canvas} aria-hidden="true" />
      </div>
      <div className={styles.caption}>
        <h2 id="titre-table">Sur la table de couture</h2>
        <p className={styles.hint}>
          <span className={styles.instructions}>
            <MoveHorizontal size={17} aria-hidden="true" />
            <span>Touchez un tissu pour ouvrir sa page.<span className={styles.gesture}> Tirez dessus pour le plisser.</span></span>
          </span>
          {selection && <span className={styles.selection} aria-hidden="true">{selection}</span>}
        </p>
        <nav className={styles.links} aria-label="Explorer l’atelier">
          <Link href="/cours">Découvrir les cours</Link>
          <Link href="/blog">Tous les articles</Link>
        </nav>
      </div>
    </section>
  )
}
