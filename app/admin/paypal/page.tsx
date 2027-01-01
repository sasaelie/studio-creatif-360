import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getAdminToken } from '@/lib/admin-session'
import { readPaypalRecord } from '@/lib/paypal-store'
import { studioScope } from '@/lib/studio-scope'
import { logoutAction } from '../actions'
import admin from '../Admin.module.css'
import shared from '../virements/Virements.module.css'
import type { PaypalStatus } from './actions'
import ProfilPaypal from './ProfilPaypal'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = {
  title: 'PayPal',
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
}

const notices: Record<PaypalStatus, string> = {
  saved: 'Profil enregistré. Vous pouvez choisir PayPal dans les règlements acceptés pour chaque atelier.',
  disabled: 'PayPal est désactivé pour les nouvelles demandes.',
  invalid: 'Vérifiez votre lien PayPal.Me et confirmez votre choix.',
  conflict: 'Le réglage a changé dans un autre onglet. Vérifiez le profil actuel avant de réessayer.',
  'save-error': 'Enregistrement non confirmé. Vérifiez le profil actuel avant de réessayer.',
}

async function loadProfile() {
  try {
    const token = await getAdminToken()
    return token ? await readPaypalRecord(token) : null
  } catch (error) {
    console.error('[page.tsx > loadProfile] Lecture indisponible, type reçu', error instanceof Error ? error.name : typeof error)
    return undefined
  }
}

export default async function PaypalPage({ searchParams }: { searchParams: Promise<{ status?: string | string[] }> }) {
  const record = await loadProfile()
  if (record === null) redirect('/admin')
  if (!record) return <div className={admin.section}>
    <div className={admin.panel}>
      <h1>PayPal</h1>
      <p role="alert" className={admin.alert}>Impossible de charger le profil PayPal. Actualisez la page avant toute modification.</p>
      <Link href="/admin" prefetch={false} className={admin.primary}>Retour à l’administration</Link>
    </div>
  </div>
  const { status } = await searchParams
  const success = status === 'saved' && !!record.handle || status === 'disabled' && !record.handle
  const notice = typeof status === 'string' && Object.hasOwn(notices, status) &&
    (success || (status !== 'saved' && status !== 'disabled')) ? notices[status as PaypalStatus] : undefined
  return <section className={admin.section} aria-labelledby="titre-paypal">
    <div className={admin.panel}>
      <header className={admin.heading}>
        <div>
          <p className={admin.kicker}>Administration</p>
          <h1 id="titre-paypal">PayPal</h1>
        </div>
        <nav className={shared.nav} aria-label="Administration de l’atelier">
          <Link href="/admin" prefetch={false}>Coordonnées</Link>
          <Link href="/admin/seances" prefetch={false}>Séances</Link>
          <Link href="/admin/virements" prefetch={false}>Virements</Link>
          <form action={logoutAction}><button type="submit">Se déconnecter</button></form>
        </nav>
      </header>
      {studioScope() === 'preview' && <p className={admin.alert}>Mode d’essai. Utilisez uniquement des données fictives.</p>}
      <ProfilPaypal key={record.revision + (notice ?? '')} {...record} notice={notice} success={success} />
    </div>
  </section>
}
