import localFont from 'next/font/local'
import Image from 'next/image'
import Link from 'next/link'
import { User } from 'lucide-react'
import NavigationThread from '@/components/navigation/NavigationThread'
import { deroulement } from '@/data/ateliers-prives'
import { site } from '@/data/site'
import { pageMetadata } from '@/lib/page-metadata'
import AteliersPrives from '../AteliersPrives'
import styles from './Prives.module.css'

const newsreader = localFont({ src: './fonts/newsreader.woff2', weight: '400', variable: '--font-newsreader' })
const familjen = localFont({ src: './fonts/familjen-grotesk.woff2', weight: '400 700' })

export const metadata = pageMetadata({
  path: '/ateliers/prives',
  title: 'Cours particuliers et ateliers privés de couture près de Liège',
  description: 'Kimono, training large stylisé ou djellaba ? Découvrez les coupes et les tissus des futurs ateliers privés de couture du Studio à Liège.',
  image: { src: '/atelier/kimono/silhouette.webp', alt: 'La veste kimono rose du Studio' },
})

export default function PrivateWorkshopsPage() {
  return <div className={`${styles.page} ${newsreader.variable} ${familjen.className}`}>
    <nav className={styles.navigation} aria-label="Retour au Studio">
      <Link className={styles.back} href="/ateliers#prive" aria-label="Retour aux ateliers">
        <svg viewBox="0 0 24 20" fill="none" stroke="currentColor" strokeWidth="1.25" aria-hidden="true">
          <path d="M22 10H2M10 2l-8 8 8 8" />
        </svg>
        <span>Nos ateliers</span>
      </Link>
      <Link href="/" className={styles.studio} aria-label="Studio Créatif 360 — accueil">
        <Image src="/atelier/silhouettes/logo.webp" alt="" width={124} height={124} loading="eager" unoptimized />
        {site.name}
      </Link>
      <Link href="/espace" className={styles.account} prefetch={false} aria-label="Mon espace" title="Mon espace">
        <User size={21} strokeWidth={1.4} aria-hidden="true" />
      </Link>
    </nav>
    <div className={styles.feedback}><NavigationThread /></div>
    <AteliersPrives />
    <div className={styles.info}>
      <details>
        <summary>Comment se déroule l’atelier ?</summary>
        {deroulement.map(texte => <p key={texte}>{texte}</p>)}
      </details>
      <p className={styles.status}>Réservations à venir.</p>
    </div>
  </div>
}
