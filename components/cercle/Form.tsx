'use client'

import { useState, useTransition, type FormEvent, type ReactNode } from 'react'
import { unstable_rethrow } from 'next/navigation'
import { preparePhoto } from '@/components/messages/photo'
import { circleAction } from './actions'
import styles from './Cercle.module.css'

type Props = {
  command: 'create' | 'note' | 'flower' | 'unflower' | 'remove' | 'remove-note' | 'approve' | 'approve-note'
  team?: boolean
  id?: string
  button: string
  children?: ReactNode
}

const notices = {
  limited: 'La limite de publications ou de commentaires est atteinte. Réessayez demain.',
  contact: 'Gardez vos coordonnées privées. Retirez les liens, numéros et adresses avant de partager.',
  invalid: 'Vérifiez votre texte et actualisez le Cercle si la création ou le groupe a changé.',
  photo: 'Photo illisible. Choisissez une image JPEG ou PNG de 3 Mo maximum.',
  unavailable: 'Envoi non confirmé. Actualisez le Cercle avant de réessayer.',
}

export default function Form({ command, team = false, id, button, children }: Props) {
  const [busy, start] = useTransition()
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)
  const flower = command === 'flower' || command === 'unflower'
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const form = event.currentTarget
    const data = new FormData(form)
    data.set('command', command)
    if (id) data.set('id', id)
    setError('')
    setSent(false)
    start(async () => {
      try {
        if (command === 'create') {
          const image = data.get('photo')
          if (!(image instanceof File) || !image.size) return setError(notices.photo)
          const result = await preparePhoto(image)
          if ('error' in result) return setError(result.error)
          data.set('photo', result.file)
        }
        const status = await circleAction(team, data)
        if (status === 'submitted') {
          form.reset()
          setSent(true)
        } else if (status !== 'done') setError(notices[status])
      } catch (reason) {
        unstable_rethrow(reason)
        setError(notices.unavailable)
      }
    })
  }
  return <form className={styles.form} onSubmit={submit} method="post">
    {children && <fieldset disabled={busy}>{children}</fieldset>}
    <button className={flower ? styles.flower : command.startsWith('remove') ? styles.remove : styles.submit}
      disabled={busy} type="submit" aria-pressed={flower ? command === 'unflower' : undefined}>
      {flower && <svg viewBox="-23 -23 46 46" width="30" height="30" aria-hidden="true">
        <path d="M0 -7C-12 -26 12 -27 5 -8C22 -20 27 4 9 2C26 14 4 27 2 10C-6 28 -23 10 -8 4C-28 1 -14 -19 0 -7Z"
          stroke="#833455" strokeWidth="1.5" fill={command === 'unflower' ? '#f3a5bf' : '#fff5f9'} />
        <circle cx="1" cy="1" r="5" fill="#ffda85" />
      </svg>}
      {busy ? 'Un instant…' : button}
    </button>
    {error && <p role="alert">{error}</p>}
    {sent && <p role="status">{command === 'create'
      ? 'Création reçue. Retrouvez-la dans « Mes créations » pendant que l’équipe la vérifie.'
      : 'Votre mot apparaîtra après lecture par l’équipe.'}</p>}
  </form>
}
