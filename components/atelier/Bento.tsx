'use client'

import Link from 'next/link'
import { useRef } from 'react'
import { site } from '@/data/site'
import Machine from './Machine'
import Calendrier from './Calendrier'
import AppareilPhoto from './AppareilPhoto'
import Carnet from './Carnet'
import Ordinateur from './Ordinateur'
import { Patron, Puzzle } from './PetitsMotifs'
import PlanAtelier from './PlanAtelier'
import { useBentoMotion } from './useBentoMotion'
import styles from './Bento.module.css'

export default function Bento() {
  const cadre = useRef<HTMLElement>(null)
  useBentoMotion(cadre)
  return <nav id="activites" ref={cadre} className={styles.bento} aria-label="Ateliers et ressources">
    <Link id="couture" data-bento="ateliers" href="/ateliers" prefetch className={styles.couture}>
      <div className={styles.coupon}>
        <div className={styles.offre}>
          <div>
            <h2>Nos ateliers</h2>
            <p>Couture pour débutants</p>
          </div>
          <dl id="tarifs" aria-label="Couture pour débutants, tarifs par séance">
            <div>
              <dt><span className="sr-only">Groupe </span>Enfants</dt>
              <dd>{site.workshopHours.child} h</dd>
              <dd>{site.workshopFee.child} €</dd>
            </div>
            <div>
              <dt><span className="sr-only">Groupe </span>Adultes</dt>
              <dd>{site.workshopHours.adult} h</dd>
              <dd>{site.workshopFee.adult} €</dd>
            </div>
          </dl>
          <p className={styles.capacite}>{site.groupCapacity} places par groupe</p>
        </div>
        <div className={styles.motif}><Machine /></div>
      </div>
    </Link>
    <Link id="reserver" data-bento="reservation" href="/reservation" prefetch={false} className={styles.agenda}>
      <div className={styles.coupon}>
        <div className={styles.motif}><Calendrier /></div>
        <h2>Réserver</h2>
        <p>Séances et groupes</p>
      </div>
    </Link>
    <div id="photos" data-bento="photos" className={styles.photos}>
      <div className={styles.coupon}>
        <AppareilPhoto />
        <h2>Dans l’atelier</h2>
        <p id="statut-photos">Bientôt disponible</p>
      </div>
    </div>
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
        <p>Voir les programmes</p>
      </div>
    </Link>
    <Link id="patron" data-bento="patron" href="/patron-gratuit" className={styles.patron}>
      <div className={styles.coupon}>
        <div className={styles.motif}><Patron /></div>
        <h2>Patron gratuit</h2>
        <p>Un chouchou à coudre</p>
      </div>
    </Link>
    <div id="jeux" data-bento="jeux" role="group" aria-labelledby="titre-jeux" aria-disabled="true" className={styles.jeux}>
      <div className={styles.coupon}>
        <div className={styles.motif}><Puzzle /></div>
        <h2 id="titre-jeux">Jeux</h2>
        <p>Bientôt disponible</p>
      </div>
    </div>
    <div id="plan" data-bento="localisation" className={styles.plan}>
      <div className={styles.coupon}><PlanAtelier compact /></div>
    </div>
  </nav>
}
