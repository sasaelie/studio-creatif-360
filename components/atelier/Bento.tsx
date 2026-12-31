'use client'

import Link from 'next/link'
import { useRef } from 'react'
import { CalendarDays } from 'lucide-react'
import { site } from '@/data/site'
import Machine from './Machine'
import Carnet from './Carnet'
import Ordinateur from './Ordinateur'
import { useBentoMotion } from './useBentoMotion'
import styles from './Bento.module.css'

export default function Bento() {
  const cadre = useRef<HTMLElement>(null)
  useBentoMotion(cadre)
  return <nav id="activites" ref={cadre} className={styles.bento} aria-label="Ateliers et ressources">
    <a id="couture" data-bento="couture" href="#programme" className={styles.couture}>
      <div className={styles.coupon}>
        <div className={styles.motif}><Machine /></div>
        <div className={styles.offre}>
          <h2>Cours de couture</h2>
          <p>{site.groupCapacity} places par groupe</p>
          <dl id="tarifs" aria-label="Tarifs habituels par séance">
            <div>
              <dt>Groupe enfants</dt>
              <dd>{site.workshopHours.child} h</dd>
              <dd>{site.workshopFee.child} €</dd>
            </div>
            <div>
              <dt>Groupe adultes</dt>
              <dd>{site.workshopHours.adult} h</dd>
              <dd>{site.workshopFee.adult} €</dd>
            </div>
          </dl>
          <span className={styles.dates}><CalendarDays size={18} aria-hidden="true" /> Voir les dates</span>
        </div>
      </div>
    </a>
    <Link id="blog" data-bento="blog" href="/blog" className={styles.carnet}>
      <div className={styles.coupon}>
        <div className={styles.motif}><Carnet /></div>
        <h2>Le blog</h2>
        <p>Idées et conseils</p>
      </div>
    </Link>
    <Link id="cours" data-bento="cours" href="/cours" className={styles.cours}>
      <div className={styles.coupon}>
        <div className={styles.motif}><Ordinateur /></div>
        <h2>Cours en ligne</h2>
        <p>Bientôt disponible</p>
      </div>
    </Link>
  </nav>
}
