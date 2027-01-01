import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getAdminToken } from '@/lib/admin-session'
import { readBankRecord } from '@/lib/bank-store'
import { studioScope } from '@/lib/studio-scope'
import { logoutAction } from '../actions'
import admin from '../Admin.module.css'
import { type BankStatus } from './actions'
import CompteVirement from './CompteVirement'
import styles from './Virements.module.css'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = {
  title: 'Virements',
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
}

const notices: Record<BankStatus, string> = {
  saved: 'Coordonnées bancaires enregistrées. Les prochaines demandes de virement utiliseront ce compte.',
  conflict: 'Le compte a changé dans un autre onglet. Relisez les coordonnées à jour avant de les modifier.',
  invalid: 'Les coordonnées n’ont pas été enregistrées. Vérifiez le bénéficiaire et l’IBAN.',
  'save-error': 'Enregistrement non confirmé. Vérifiez le compte affiché avant de réessayer.',
}

async function loadAccount() {
  try {
    const token = await getAdminToken()
    return token ? await readBankRecord(token) : null
  } catch (error) {
    console.error('[page.tsx > loadAccount] Lecture indisponible, type reçu', error instanceof Error ? error.name : typeof error)
    return undefined
  }
}

export default async function BankPage({ searchParams }: { searchParams: Promise<{ status?: string | string[] }> }) {
  const record = await loadAccount()
  if (record === null) redirect('/admin')
  if (!record) return <div className={admin.section}>
    <div className={admin.panel}>
      <h1>Virements</h1>
      <p role="alert" className={admin.alert}>Impossible de charger le compte. Actualisez la page avant toute modification.</p>
      <Link href="/admin" prefetch={false} className={admin.primary}>Retour à l’administration</Link>
    </div>
  </div>
  const { status } = await searchParams
  const saved = status === 'saved' && Boolean(record.details) && !record.legacy
  const notice = typeof status === 'string' && Object.hasOwn(notices, status) && (status !== 'saved' || saved)
    ? notices[status as BankStatus] : undefined
  return <section className={admin.section} aria-labelledby="titre-virements">
    <div className={admin.panel}>
      <header className={admin.heading}>
        <div>
          <p className={admin.kicker}>Administration</p>
          <h1 id="titre-virements">Virements</h1>
        </div>
        <nav className={styles.nav} aria-label="Administration de l’atelier">
          <Link href="/admin" prefetch={false}>Coordonnées</Link>
          <Link href="/admin/seances" prefetch={false}>Séances</Link>
          <Link href="/admin/paypal" prefetch={false}>PayPal</Link>
          <form action={logoutAction}><button type="submit">Se déconnecter</button></form>
        </nav>
      </header>
      {studioScope() === 'preview' && <p className={admin.alert}>Mode d’essai. Utilisez uniquement des coordonnées fictives.</p>}
      <CompteVirement key={record.revision + (notice ?? '')} details={record.details}
        revision={record.revision} legacy={record.legacy} notice={notice} saved={saved} />
    </div>
  </section>
}
