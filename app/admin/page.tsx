import { Suspense } from 'react'
import SubmitButton from './SubmitButton'
import { unreadMessages } from '@/lib/member-messages'
import type { Metadata } from 'next'
import Link from 'next/link'
import PasswordField from '@/components/ui/PasswordField'
import { adminConfigured, isAdmin } from '@/lib/admin-session'
import { contactStoreConfigured, readContactRecord } from '@/lib/contact-store'
import type { ContactRecord } from '@/lib/contact-values'
import { loginAction, logoutAction, saveContactAction, type AdminStatus } from './actions'
import buttons from '@/components/ui/ActionLink.module.css'
import styles from './Admin.module.css'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Administration',
  robots: { index: false, follow: false },
}

const notices: Record<AdminStatus, string> = {
  'login-error': 'Connexion refusée. Vérifiez votre adresse e-mail et votre mot de passe.',
  'session-expired': 'Votre session a expiré. Reconnectez-vous pour modifier les coordonnées.',
  unavailable: 'L’administration est momentanément indisponible. Réessayez plus tard.',
  invalid: 'Vérifiez l’adresse e-mail, le format international du numéro WhatsApp et la limite de 160 caractères de la précision.',
  conflict: 'Les coordonnées ont changé depuis l’ouverture de ce formulaire. La version actuelle est affichée ci-dessous. Relisez-la avant de saisir à nouveau votre modification.',
  'save-error': 'L’enregistrement n’a pas pu être confirmé. Vérifiez les coordonnées affichées avant de réessayer.',
  saved: 'Les coordonnées ont été enregistrées.',
  'signed-out': 'Vous êtes déconnecté.',
  'logout-error': 'Impossible de confirmer la déconnexion. Réessayez.',
}

async function UnreadCount() {
  const count = await unreadMessages(true)
  return count ? ' (' + count + ')' : null
}

function Notice({ status }: { status?: AdminStatus }) {
  if (!status) return null
  const success = status === 'saved' || status === 'signed-out'
  return <p role={success ? 'status' : 'alert'} className={success ? styles.success : styles.alert}>{notices[status]}</p>
}

async function ContactForm({ status }: { status?: AdminStatus }) {
  if (!contactStoreConfigured()) return <Notice status="unavailable" />
  let record: ContactRecord
  try {
    record = await readContactRecord()
  } catch (error) {
    console.error('[page.tsx > ContactForm] Lecture des coordonnées impossible ; type reçu :', error instanceof Error ? error.name : typeof error)
    return <p role="alert" className={styles.alert}>Impossible de charger les coordonnées. Actualisez cette page avant de réessayer.</p>
  }
  return <>
    <Notice status={status} />
    <p className={styles.intro}>Ces coordonnées sont publiques et permettent aux visiteurs de joindre l’atelier.</p>
    {/* Une nouvelle révision recharge les champs, même après une navigation sans rechargement complet. */}
    <form key={record.revision ?? ''} action={saveContactAction} className={styles.form}>
      <input type="hidden" name="revision" value={record.revision ?? ''} />
      <div className={styles.field}>
        <label htmlFor="contact-email">Adresse e-mail publique</label>
        <input id="contact-email" name="email" type="email" autoComplete="email" autoCapitalize="none" spellCheck={false} required maxLength={254} defaultValue={record.email} />
      </div>
      <div className={styles.field}>
        <label htmlFor="contact-whatsapp">Numéro WhatsApp (facultatif)</label>
        <input id="contact-whatsapp" name="whatsapp" type="tel" autoComplete="tel" maxLength={64} defaultValue={record.whatsapp} aria-describedby="aide-whatsapp" />
        <p id="aide-whatsapp">Indiquez l’indicatif du pays. En Belgique, remplacez le premier zéro par +32, par exemple +32 475 12 34 56. Laissez vide pour proposer uniquement l’e-mail.</p>
      </div>
      <div className={styles.field}>
        <label htmlFor="contact-note">Précision de contact (facultative)</label>
        <textarea id="contact-note" name="note" rows={3} maxLength={160} defaultValue={record.note} aria-describedby="aide-precision" />
        <p id="aide-precision">160 caractères maximum, par exemple pour préciser quand vous joindre.</p>
      </div>
      <SubmitButton className={styles.primary} label="Enregistrer les coordonnées" pendingLabel="Enregistrement…" />
    </form>
  </>
}

export default async function AdminPage({ searchParams }: {
  searchParams: Promise<{ status?: string | string[] }>
}) {
  const { status: query } = await searchParams
  const status = typeof query === 'string' && Object.hasOwn(notices, query) ? query as AdminStatus : undefined
  const configured = adminConfigured()
  let available = configured
  let authenticated = false
  if (configured) {
    try {
      authenticated = await isAdmin()
    } catch (error) {
      console.error('[page.tsx > AdminPage] Session inaccessible ; type reçu :', error instanceof Error ? error.name : typeof error)
      available = false
    }
  }

  return (
    <section className={styles.section} aria-labelledby="titre-administration">
      <div className={styles.panel}>
        {authenticated && <Link href="/espace" className={styles.back} prefetch={false}>← Mon espace</Link>}
        <header className={styles.heading}>
          <div>
            <p className={styles.kicker}>Administration</p>
            <h1 id="titre-administration">{authenticated ? 'Coordonnées de l’atelier' : 'Accès administrateur'}</h1>
          </div>
          {authenticated && <form action={logoutAction}><SubmitButton className={styles.secondary} label="Se déconnecter" pendingLabel="Déconnexion…" /></form>}
        </header>
        {!configured ? <p role="status" className={styles.intro}>L’accès administrateur n’est pas encore activé.</p> :
          !available ? <Notice status="unavailable" /> : authenticated ? (
          <>
            <nav aria-label="Administration de l’atelier" className={styles.intro + ' ' + buttons.group}>
              <Link href="/admin/seances" prefetch={false} className={styles.primary}>Gérer les séances</Link>
              <Link href="/admin/virements" prefetch={false} className={styles.primary}>Virements</Link>
              <Link href="/admin/paypal" prefetch={false} className={styles.primary}>PayPal</Link>
              <Link href="/admin/messages" prefetch={false} className={styles.primary}>Messages<Suspense fallback={null}><UnreadCount /></Suspense></Link>
              <Link href="/admin/cercle" prefetch={false} className={styles.primary}>Modérer le Cercle</Link>
              <Link href="/admin/statistiques" prefetch={false} className={styles.primary}>Statistiques</Link>
            </nav>
            <Suspense fallback={<p role="status">Chargement des coordonnées…</p>}>
              <ContactForm status={status === 'signed-out' || status === 'login-error' || status === 'session-expired' ? undefined : status} />
            </Suspense>
          </>
        ) : (
          <>
            <Notice status={status === 'login-error' || status === 'session-expired' || status === 'signed-out' || status === 'unavailable' || status === 'logout-error' ? status : undefined} />
            <form action={loginAction} className={styles.form}>
              <div className={styles.field}>
                <label htmlFor="admin-email">Adresse e-mail de connexion</label>
                <input id="admin-email" type="email" name="email" autoComplete="username" autoCapitalize="none" spellCheck={false} maxLength={254} required />
              </div>
              <PasswordField id="admin-password" label="Mot de passe administrateur" autoComplete="current-password" />
              <SubmitButton className={styles.primary} label="Se connecter" pendingLabel="Connexion…" />
            </form>
          </>
        )}
      </div>
    </section>
  )
}
