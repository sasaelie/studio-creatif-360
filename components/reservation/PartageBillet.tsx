'use client'

import { useRef, useState } from 'react'
import { QRCodeCanvas } from 'qrcode.react'
import { getEmailHref } from '@/data/site'
import type { AdminWorkshop, BookingActions, Participant } from '@/lib/organiser'
import { confirmed } from '@/lib/demo-payment'
import { useTicketPath } from './demo-tickets'
import { validRequest } from '@/lib/ticket'
import { formatSession } from '@/lib/workshop-types'
import styles from './FicheSeance.module.css'

type Props = Omit<BookingActions, 'manage'> & { session: AdminWorkshop; person: Participant }

export default function PartageBillet({ session, person, loadTicket, simulateDelivery }: Props) {
  const ticketPath = useTicketPath()
  const [link, setLink] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const canvas = useRef<HTMLCanvasElement>(null)
  const { day, start, end } = formatSession(session)
  const subject = 'Votre réservation · ' + session.title
  const body = 'Bonjour,\n\nVotre place est réservée pour ' + session.title + ' le ' + day +
    ' de ' + start + ' à ' + end + '.\nRetrouvez votre réservation et son QR code grâce à ce lien personnel.\n' +
    link + '\n\nÀ bientôt à l’atelier,\nStudioCreatif360'

  function failed(action: string, reason: unknown) {
    console.error('[PartageBillet.tsx > ' + action + '] Réservation indisponible, type reçu',
      reason instanceof Error ? reason.name : typeof reason)
    setError(action === 'prepare' ? 'Réservation inaccessible. Actualisez le planning et vérifiez le règlement.'
      : 'Partage indisponible. Vous pouvez télécharger le QR code ou préparer un e-mail.')
  }

  async function prepare() {
    setPending(true)
    setError('')
    try {
      // Ne récupérer le lien privé que pour la personne choisie, après contrôle du règlement.
      const id = simulateDelivery ? (person.ticketId ?? person.id)
        : await loadTicket?.(session.id, person.id)
      if (!id || !validRequest(id)) return failed('prepare', id)
      setLink(location.origin + ticketPath(id, Boolean(simulateDelivery)))
    } catch (reason) {
      failed('prepare', reason)
    } finally {
      setPending(false)
    }
  }

  async function share() {
    if (!canvas.current || !navigator.share) return failed('share', canvas.current)
    try {
      const file = new File([await new Promise<Blob>((resolve, reject) => {
        canvas.current?.toBlob(value => value ? resolve(value) : reject(new Error('PNG indisponible')))
      })], 'reservation-studio360.png', { type: 'image/png' })
      if (navigator.canShare?.({ files: [file] })) await navigator.share({ title: subject, files: [file] })
      else await navigator.share({ title: subject, url: link })
    } catch (reason) {
      if (reason instanceof Error && reason.name === 'AbortError') return
      failed('share', reason)
    }
  }

  function download() {
    if (!canvas.current) return failed('download', canvas.current)
    const anchor = document.createElement('a')
    anchor.href = canvas.current.toDataURL()
    anchor.download = 'reservation-studio360.png'
    anchor.click()
  }

  if (simulateDelivery && !confirmed(person, session.price_cents)) return null
  return <div className={styles.share}>
    {!link ? <button className={styles.main} type="button" onClick={prepare} disabled={pending}>
      {pending ? 'Préparation…' : 'Envoyer la réservation'}
    </button> : <>
      <QRCodeCanvas ref={canvas} value={link} marginSize={4} size={512} level="M" role="img" aria-label="QR code de la réservation" />
      <p>Pour {person.email} · {day}, {start} – {end}</p>
      {simulateDelivery ? <>
        <button className={styles.main} type="button" onClick={() => simulateDelivery(session.id, person.id)}>
          {person.sent ? 'Simuler un nouvel envoi' : 'Simuler l’envoi'}
        </button>
        {person.sent && <p role="status">Réservation disponible dans « Participants ». Aucun e-mail réel envoyé.</p>}
      </> : <>
        <a className={styles.main} href={getEmailHref(person.email, subject) + '&body=' + encodeURIComponent(body)}>Préparer l’e-mail</a>
        <p>Votre messagerie s’ouvre avec le lien de la réservation. Vérifiez le destinataire puis envoyez le message.</p>
        {typeof navigator.share === 'function' && <button type="button" className={styles.subtle} onClick={share}>Partager la réservation</button>}
        <button type="button" className={styles.subtle} onClick={download}>Télécharger le QR code</button>
      </>}
      <button type="button" className={styles.subtle} onClick={() => setLink('')}>Masquer le QR code</button>
    </>}
    {error && <p role="alert">{error}</p>}
  </div>
}
