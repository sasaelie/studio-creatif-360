'use client'

import Link from 'next/link'
import { useEffect, useId, useState } from 'react'
import { Map, Navigation } from 'lucide-react'
import { site } from '@/data/site'
import styles from './PlanAtelier.module.css'

// Le numéro de boîte sert au courrier. Le guidage doit viser l’entrée du bâtiment.
const destination = encodeURIComponent([site.address[0].split(',')[0], ...site.address.slice(1)].join(', '))
const directions = 'https://www.google.com/maps/dir/?api=1&destination=' + destination
const embed = 'https://www.google.com/maps?q=' + destination + '&hl=fr&z=17&output=embed'

function CartePliee() {
  return <svg className={styles.carte} aria-hidden="true" focusable="false" viewBox="0 0 128 96">
    <path d="M17 33L48 25L80 35L107 27L119 76L83 86L47 76L8 85Z" fill="#fffdfb" />
    <path d="M48 25L80 35L83 86L47 76Z" fill="#e1dcf0" />
    <path d="M15 46L32 42L35 53L13 58M49 61L67 66L61 79L47 75M95 32L101 53L112 49L107 27Z" fill="#a8d7c6" stroke="none" />
    <path d="M23 70C34 56 50 72 56 54S25 44 31 59S74 73 79 58" strokeDasharray="3 4" stroke="#98405e" />
    <g className={styles.epingle}>
      <path d="M79 59C73 52 58 36 58 26A21 21 0 1 1 100 26C100 37 86 53 79 59Z" fill="#ec91a9" />
      <path d="M75 20C71 10 87 10 83 20C94 14 99 30 86 28C95 37 80 43 79 33C77 44 63 36 72 28C60 29 64 14 75 20Z" fill="#fff9f9" strokeWidth="1.35" />
      <circle cx="79" cy="25" r="4" fill="#ffd47f" strokeWidth="1.35" />
    </g>
    <path d="M49 15L43 12M53 9L50 4M109 13L116 8" stroke="#a84467" />
  </svg>
}

export default function PlanAtelier({ compact = false }: { compact?: boolean }) {
  const [visible, setVisible] = useState<boolean | null>(null)
  const planId = useId()
  useEffect(() => setVisible(false), [])

  return <div className={styles.block} data-compact={compact || undefined}>
    <div className={styles.place}>
      <div>
        {compact ? <h2><Link href="/localisation">Localisation</Link></h2> : <h2>{site.legalName}</h2>}
        <address>{site.address[0]}<br />{site.address[1]}, {site.address[2]}</address>
      </div>
      <CartePliee />
    </div>
    <div className={styles.actions}>
      {visible !== null && <button className={styles.mapButton} type="button" aria-expanded={visible}
        aria-controls={planId} onClick={() => setVisible(!visible)}>
        <Map size={17} aria-hidden="true" />{visible ? 'Fermer le plan' : 'Plan Google Maps'}
      </button>}
      <a className={styles.directions} href={directions} target="_blank" rel="noopener noreferrer">
        <Navigation size={16} aria-hidden="true" />{compact ? 'Itinéraire' : 'Préparer mon itinéraire'}
        <span className="sr-only"> dans Google Maps, nouvel onglet</span>
      </a>
    </div>
    <div id={planId} hidden={!visible}>
      {visible && <iframe className={styles.plan} title="Plan Google Maps de l’atelier à Seraing"
        referrerPolicy="no-referrer" src={embed} allowFullScreen />}
    </div>
  </div>
}
