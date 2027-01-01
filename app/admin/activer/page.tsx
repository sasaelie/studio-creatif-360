import type { Metadata } from 'next'
import Link from 'next/link'
import { adminConfigured } from '@/lib/admin-session'
import styles from '../Admin.module.css'
import Activation from './Activation'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = {
  title: 'Activer mon accès',
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
}

export default function ActivationPage() {
  return <section className={styles.section} aria-labelledby="titre-activation">
    <div className={styles.panel}>
      <header className={styles.heading}>
        <div>
          <p className={styles.kicker}>Administration</p>
          <h1 id="titre-activation">Activer mon accès</h1>
        </div>
      </header>
      {adminConfigured() ? <Activation /> :
        <p className={styles.alert} role="status">L’accès administrateur n’est pas encore activé.</p>}
      <p className={styles.return}><Link href="/admin" prefetch={false}>Déjà activé ? Se connecter</Link></p>
    </div>
  </section>
}
