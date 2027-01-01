'use client'

import Link from 'next/link'
import { useActionState, useEffect, useLayoutEffect, useRef, useState } from 'react'
import PasswordField from '@/components/ui/PasswordField'
import { claimBooking, finishAccess, identify, updateProfile } from './actions'
import styles from './Space.module.css'

type Access = 'login' | 'signup' | 'reset'

function NameFields({ first, last }: { first?: string; last?: string }) {
  return <div className={styles.fields}>
    <label>Prénom<input name="first" autoComplete="given-name" maxLength={100} defaultValue={first} required /></label>
    <label>Nom<input name="last" autoComplete="family-name" maxLength={100} defaultValue={last} required /></label>
  </div>
}

function Consent() {
  return <label className={styles.check}>
    <input type="checkbox" name="adult" value="yes" required />
    <span>J’ai 18 ans ou plus. J’accepte la création de mon espace et j’ai lu les <a href="/rgpd" target="_blank" rel="noopener noreferrer">informations sur mes données</a>.</span>
  </label>
}

function Identify({ mode }: { mode: Access }) {
  const [message, submit, pending] = useActionState(identify, '')
  return <form className={styles.form} action={submit}>
    {mode === 'signup' && <p>Un e-mail pour vérifier votre adresse, puis votre nom, votre prénom et un mot de passe. Pour un enfant, le responsable légal crée son propre compte.</p>}
    {mode === 'reset' && <p>Recevez un lien personnel pour choisir un nouveau mot de passe.</p>}
    <input type="hidden" name="mode" value={mode} />
    <input hidden tabIndex={-1} aria-hidden="true" name="website" autoComplete="off" />
    <label>Adresse e-mail<input name="email" type="email" maxLength={254} autoCapitalize="none" autoComplete="username" required /></label>
    {mode === 'login' && <PasswordField id="member-password" label="Mot de passe" autoComplete="current-password" />}
    {message && <p className={styles.notice} role="status">{message}</p>}
    <button className={styles.button} disabled={pending}>{pending ? 'Un instant…' : mode === 'login' ? 'Se connecter' : 'Recevoir mon lien'}</button>
  </form>
}

export function AccessForm({ initial }: { initial: Access }) {
  const [mode, setMode] = useState(initial)
  return <>
    <div role="group" aria-label="Accès à mon espace" className={styles.tabs}>
      <button type="button" onClick={() => setMode('login')} aria-pressed={mode === 'login'}>Connexion</button>
      <button type="button" onClick={() => setMode('signup')} aria-pressed={mode === 'signup'}>Créer un compte</button>
    </div>
    <Identify key={mode} mode={mode} />
    <div className={styles.links}>
      {mode === 'reset' ? <button onClick={() => setMode('login')}>Retour à la connexion</button>
        : <button onClick={() => setMode('reset')}>Mot de passe oublié ?</button>}
    </div>
  </>
}

export function Activate() {
  const secret = useRef('')
  const fields = useRef<HTMLFormElement>(null)
  const [mode,setMode] = useState<'invite'|'recovery'|'missing'>()
  const [message, submit, pending] = useActionState(finishAccess, '')
  useEffect(() => {
    function read() {
      if (!location.hash && secret.current) return
      fields.current?.reset()
      const hash = new URLSearchParams(location.hash.slice(1))
      const type = hash.has('invite') ? 'invite' : 'recovery'
      secret.current = hash.get(type) ?? ''
      setMode(secret.current ? type : 'missing')
      history.replaceState(history.state,'',location.pathname)
    }
    read()
    window.addEventListener('hashchange',read)
    return () => window.removeEventListener('hashchange',read)
  },[])
  if (!mode) return <p role="status">Ouverture de votre lien…</p>
  return <>
    {mode === 'missing' ? <p>Ouvrez le dernier lien reçu par e-mail pour continuer.</p> :
      <form ref={fields} className={styles.form} action={form => {
        form.set('token',secret.current)
        form.set('type',mode)
        submit(form)
      }}>
        {mode === 'invite' && <NameFields />}
        <PasswordField id="member-password" label="Nouveau mot de passe" autoComplete="new-password"
          hint="Au moins 12 caractères. Essayez une phrase que vous seul connaissez." />
        <PasswordField id="member-confirmation" name="confirmation" label="Confirmez votre mot de passe" autoComplete="new-password" />
        {mode === 'invite' && <Consent />}
        {message && <p role="alert" className={styles.notice}>{message}</p>}
        <button className={styles.button} disabled={pending}>{pending ? 'Un instant…' : mode === 'invite' ? 'Créer mon espace' : 'Enregistrer mon mot de passe'}</button>
      </form>}
    <div className={styles.links}><Link href={mode === 'invite' ? '/espace?mode=signup' : '/espace?mode=reset'}>Demander un nouveau lien</Link>
      <Link href="/espace">Se connecter</Link></div>
  </>
}

export function Greeting({ first }: { first: string }) {
  const title = useRef<HTMLHeadingElement>(null)
  useLayoutEffect(() => {
    // Le premier formulaire disparaît sous les tuiles, sans changer de page.
    const heading = title.current
    if (heading && heading.getBoundingClientRect().top < 0) {
      window.scrollTo({ top: 0, behavior: 'instant' })
      heading.focus({ preventScroll: true })
    }
  }, [])
  return <h1 tabIndex={-1} ref={title}>Bonjour <em>{first}</em></h1>
}

export function ProfileForm({ first, last, email }: {first?: string; last?: string; email: string}) {
  const [message, submit, pending] = useActionState(updateProfile,'')
  return <form className={styles.form} action={submit}>
    <p>Adresse vérifiée · {email}</p>
    <NameFields first={first} last={last} />
    {!first && <Consent />}
    {message && <p role="status" className={styles.notice}>{message}</p>}
    <button className={styles.button} disabled={pending}>{pending ? 'Enregistrement…' : first ? 'Enregistrer' : 'Ouvrir mon espace'}</button>
  </form>
}

export function Claim() {
  const [message, submit, pending] = useActionState(claimBooking,'')
  return <details className={styles.claim}>
    <summary>Retrouver une réservation faite sans compte</summary>
    <form className={styles.form} action={submit}>
      <p>Copiez le lien personnel reçu par e-mail. L’adresse de la réservation doit être celle de votre compte.</p>
      <label>Lien de réservation<input name="link" autoComplete="off" maxLength={512} required /></label>
      {message && <p role="status" className={styles.notice}>{message}</p>}
      <button className={styles.button} disabled={pending}>Ajouter à mon espace</button>
    </form>
  </details>
}
