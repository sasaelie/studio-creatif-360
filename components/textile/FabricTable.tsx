'use client'

import Link from 'next/link'
import { ArrowUpRight, MoveHorizontal } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { discoveryCards, openingProject } from '@/data/discovery'
import Illustration from '@/components/ui/Illustration'
import { mountCloth } from './mountCloth'
import styles from './FabricTable.module.css'

const project = discoveryCards.find(item => item.href === openingProject)

export default function FabricTable() {
  const table = useRef<HTMLElement>(null)
  const swatch = useRef<HTMLAnchorElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (!table.current || !swatch.current || !canvas.current) {
      console.error('[FabricTable.tsx > FabricTable] Coupon introuvable pour le projet reçu', openingProject)
      return
    }
    return mountCloth(table.current, swatch.current, canvas.current)
  }, [])

  if (!project) return <Link href="/blog">Découvrir le blog de couture</Link>

  return (
    <section ref={table} className={styles.table} aria-label="Sur la table de couture">
      <div className={styles.board}>
        <Link ref={swatch} className={styles.swatch} href={project.href}
          aria-label={project.title} draggable={false} prefetch={false}>
          <div className={styles.fabric}>
            <div className={styles.print}>
              <Illustration src={project.image} alt={project.imageAlt}
                sizes="(min-width: 992px) 290px, (min-width: 528px) 34vw, 63vw" priority />
            </div>
            <canvas ref={canvas} aria-hidden="true" />
            <span className={styles.corner} data-grip="" aria-hidden="true" />
          </div>
        </Link>
      </div>
      <div className={styles.caption}>
        <h2><Link href={project.href}>{project.title} <ArrowUpRight size={20} aria-hidden="true" /></Link></h2>
        <p className={styles.hint} aria-hidden="true">
          <MoveHorizontal size={17} /> Tirez sur le tissu, puis relâchez.
        </p>
        <nav className={styles.links} aria-label="Explorer l’atelier">
          <Link href="/cours">Découvrir les cours</Link>
          <Link href="/blog">Tous les articles</Link>
        </nav>
      </div>
    </section>
  )
}
