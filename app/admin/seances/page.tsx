import type { Metadata } from 'next'
import Link from 'next/link'
import ApercuParticipants from '@/components/reservation/ApercuParticipants'
import GestionAteliers from '@/components/reservation/GestionAteliers'
import CalendrierInteractif from '@/components/reservation/CalendrierInteractif'
import { paymentOptions } from '@/lib/payment-options'
import { readAdminWorkshops, workshopDates } from '@/lib/admin-workshops'
import { studioScope } from '@/lib/studio-scope'
import { logoutAction } from '../actions'
import admin from '../Admin.module.css'
import { deleteSeries, loadSeries, loadTicket, manageSeries, manageWorkshop, publishWorkshop, type WorkshopStatus } from './actions'
import styles from './Seances.module.css'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = {
  title: 'Gestion des séances',
  robots: { index: false, follow: false },
}

const notices: Record<WorkshopStatus, string> = {
  created: 'Publication réussie. Les créneaux sont visibles dans le calendrier.',
  draft: 'Brouillon enregistré. Retrouvez-le dans « Mes ateliers ».',
  paid: 'Règlement enregistré. Vous pouvez envoyer la réservation.',
  'paid-email': 'Règlement enregistré. L’e-mail de confirmation avec le lien vers le QR code est en route.',
  'paid-manual': 'Règlement enregistré. L’envoi de la confirmation est incertain. Utilisez « Envoyer la réservation » pour la partager manuellement si nécessaire.',
  deleted: 'Atelier supprimé. Toutes ses dates ont été retirées du calendrier.',
  closed: 'Inscriptions fermées. Les places déjà réservées sont conservées.',
  opened: 'Inscriptions rouvertes pour les places restantes.',
  released: 'Inscription retirée. Prévenez la personne directement.',
  conflict: 'Une séance occupe déjà cette plage horaire. Choisissez un autre créneau.',
  invalid: 'Vérifiez les informations et l’état de la séance. La date et l’heure doivent être à venir.',
  error: 'Impossible de confirmer la modification. Actualisez le planning avant de réessayer.',
}

function Notice({ status }: { status?: string | string[] }) {
  if (typeof status !== 'string' || !Object.hasOwn(notices, status)) return null
  const error = status === 'conflict' || status === 'invalid' || status === 'error' || status === 'paid-manual'
  return <p role={error ? 'alert' : 'status'} className={error ? admin.alert : admin.success}>
    {notices[status as WorkshopStatus]}
  </p>
}

export default async function WorkshopsPage({ searchParams }: {
  searchParams: Promise<{ status?: string | string[], groupe?: string | string[]; jour?: string | string[] }>
}) {
  const { status, groupe, jour } = await searchParams
  const error = status === 'conflict' || status === 'invalid' || status === 'error'
  const selected = typeof jour === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(jour) &&
    Number.isFinite(Date.parse(jour)) && new Date(jour).toISOString().slice(0, 10) === jour ? jour : undefined
  const [workshops, { available }] = await Promise.all([readAdminWorkshops(), paymentOptions()])
  const today = workshopDates().minimum
  return <div className={admin.section}>
    <div className={styles.content}>
      <header className={admin.heading}>
        <div>
          <p className={admin.kicker}>Administration</p>
          <h1>Les séances</h1>
        </div>
        <nav className={styles.links} aria-label="Administration de l’atelier">
          <Link href="/admin" prefetch={false}>Coordonnées</Link>
          <Link href="/admin/virements" prefetch={false}>Virements</Link>
          <Link href="/admin/paypal" prefetch={false}>PayPal</Link>
          <Link href="/admin/messages" prefetch={false}>Messages</Link>
          <Link href="/admin/cercle" prefetch={false}>Le Cercle</Link>
          <form action="/admin/seances" method="get">
            {selected && <input type="hidden" name="jour" value={selected} />}
            <button type="submit">Actualiser</button>
          </form>
          <form action={logoutAction}><button type="submit">Se déconnecter</button></form>
        </nav>
      </header>
      {studioScope() === 'preview' && <p className={admin.alert}>Mode d’essai. Utilisez des données fictives. Ces séances restent séparées du site public.</p>}
      {workshops === null ? <p role="alert" className={admin.alert}>Planning indisponible. Actualisez la page avant toute modification.</p>
        : <CalendrierInteractif>
          <ApercuParticipants today={today} sessions={workshops} selectedDate={selected} available={available}>
            <GestionAteliers today={today} sessions={workshops} selectedDate={selected}
              revision={!error && status ? crypto.randomUUID() : undefined} error={error} notice={<Notice status={status} />}
              initial={groupe === 'adultes' ? 'adultes' : 'enfants'} available={available}
              publish={publishWorkshop} manage={manageWorkshop} loadTicket={loadTicket}
              manageSeries={manageSeries} loadSeries={loadSeries} deleteSeries={deleteSeries} />
          </ApercuParticipants>
        </CalendrierInteractif>}
    </div>
  </div>
}
