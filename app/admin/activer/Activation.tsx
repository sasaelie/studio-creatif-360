'use client'

import { useActionState, useEffect, useRef, useState } from 'react'
import PasswordField from '@/components/ui/PasswordField'
import { acceptInvitation } from './actions'
import styles from '../Admin.module.css'

export default function Activation() {
  const invitation = useRef('')
  const fields = useRef<HTMLFormElement>(null)
  const [present, setPresent] = useState<boolean>()
  const [message, submit, pending] = useActionState(acceptInvitation, '')

  useEffect(() => {
    // Le fragment reste hors des requêtes de navigation. Un aperçu du lien ne le consomme pas.
    function readInvitation() {
      if (location.hash) {
        fields.current?.reset()
        invitation.current = new URLSearchParams(location.hash.slice(1)).get('invitation') ?? ''
        history.replaceState(history.state, '', location.pathname)
      }
      setPresent(Boolean(invitation.current))
    }
    readInvitation()
    window.addEventListener('hashchange', readInvitation)
    return () => window.removeEventListener('hashchange', readInvitation)
  }, [])

  if (present === undefined) return <p role="status">Ouverture de l’invitation…</p>
  if (!present) return <p className={styles.alert} role="alert">Ouvrez le lien personnel reçu par e-mail pour activer votre accès.</p>
  return <>
    <p className={styles.intro}>Choisissez votre mot de passe pour gérer les ateliers du Studio. Pour vos prochaines connexions, utilisez l’adresse qui a reçu cette invitation.</p>
    <form ref={fields} className={styles.form} aria-busy={pending} action={form => {
      form.set('invitation', invitation.current)
      submit(form)
    }}>
      <PasswordField id="password" label="Nouveau mot de passe" autoComplete="new-password"
        hint="Au moins 12 caractères. Choisissez une phrase que vous n’utilisez pas ailleurs." />
      <PasswordField id="confirmation" name="confirmation" label="Confirmez votre mot de passe" autoComplete="new-password" />
      {message && <p role="alert" className={styles.alert}>{message}</p>}
      <button className={styles.primary} disabled={pending} type="submit">{pending ? 'Activation en cours…' : 'Activer mon accès'}</button>
    </form>
  </>
}
