'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { getProofStatus, readProof, submitProof } from '@/app/reservation/preuve'
import PreuveMasquee from './PreuveMasquee'
import styles from './PreuveVirement.module.css'

type Status = Awaited<ReturnType<typeof getProofStatus>> | 'loading' | 'editing'

export default function PreuveVirement({ request }: { request: string }) {
  const [status, setStatus] = useState<Status>('loading')
  useEffect(() => {
    if (status !== 'loading') return
    let active = true
    void getProofStatus(request).then(result => {
      if (active) setStatus(result)
    }).catch(error => {
      console.warn('[PreuveVirement.tsx > getProofStatus] État indisponible', error instanceof Error ? error.name : typeof error)
      if (active) setStatus('unavailable')
    })
    return () => { active = false }
  }, [request, status])

  async function send(image: File) {
    const form = new FormData()
    form.set('image', image)
    const result = await submitProof(request, form)
    if (result === 'invalid') return 'Cette capture est illisible ou trop lourde. Choisissez une autre image.'
    if (result === 'retry') return 'Envoi non confirmé. Veuillez réessayer dans un instant.'
    setStatus(result === 'unavailable' ? result : 'received')
  }

  return <div className={styles.panel} data-sent={status === 'received' || undefined}>
    {status === 'loading' && <p role="status">Vérification du justificatif…</p>}
    {status === 'unavailable' && <>
      <p role="status">Le dépôt est indisponible. L’équipe peut vérifier le virement directement sur son compte.</p>
      <button type="button" className={styles.action} onClick={() => setStatus('loading')}>Réessayer</button>
    </>}
    {status === 'received' && <>
      <strong role="status">Justificatif envoyé</strong>
      <p>L’équipe vérifiera votre virement et vous confirmera la réservation par e-mail. La capture sera supprimée du site dès la validation du paiement ou l’annulation de la réservation.</p>
    </>}
    {status === 'empty' && <>
      <p>Pour accélérer la vérification, vous pouvez envoyer une capture du virement. Sans justificatif, l’équipe attendra que le montant apparaisse sur son compte.</p>
      <button type="button" className={styles.action} onClick={() => setStatus('editing')}>Joindre un justificatif</button>
    </>}
    {status === 'editing' && <>
      <p>Seule l’équipe du Studio pourra consulter la capture. Le site la supprimera à la validation du paiement ou à l’annulation de la réservation.</p>
      <p>Vérifiez votre aperçu avant l’envoi. Vous ne pourrez plus remplacer la capture depuis ce lien.</p>
      <PreuveMasquee onSend={send} onCancel={() => setStatus('empty')} />
    </>}
  </div>
}

type AdminProps = { workshop: string; booking: string; onViewed: () => void }

export function PreuveOrganisateur({ workshop, booking, onViewed }: AdminProps) {
  const [state, setState] = useState<'idle' | 'loading' | 'viewing' | 'error'>('idle')
  const canvas = useRef<HTMLCanvasElement>(null)
  const viewed = useRef(onViewed)
  const router = useRouter()
  const open = state === 'loading' || state === 'viewing'

  useEffect(() => {
    if (!open || !canvas.current) return
    const picture = canvas.current
    const roster = picture.closest('details')
    const row = picture.closest('[data-registration]')
    let active = true
    function wipe() {
      active = false
      picture.width = picture.height = 0
    }
    const close = () => {
      wipe()
      setState('idle')
    }
    const hidden = () => document.hidden || (roster && !roster.open) || picture.parentElement?.closest('[hidden]')
    const hide = () => { if (hidden()) close() }
    // L’onglet « Participants » masque la vue organisateur sans la démonter.
    const tabs = new MutationObserver(hide)
    for (let parent = picture.parentElement; parent; parent = parent.parentElement) {
      tabs.observe(parent, { attributes: true, attributeFilter: ['hidden'] })
    }
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') close() }
    const timeout = window.setTimeout(close, 60_000)
    window.addEventListener('pagehide', close)
    document.addEventListener('visibilitychange', hide)
    document.addEventListener('keydown', escape)
    roster?.addEventListener('toggle', hide)
    row?.addEventListener('submit', close)

    async function display() {
      if (hidden()) return close()
      const base64 = await readProof(workshop, booking)
      if (!active) return
      if (!base64) return setState('error')
      // L’image reste hors des URL, de l’état React et du stockage du navigateur.
      const bytes = Uint8Array.from(atob(base64), char => char.charCodeAt(0))
      const image = new Blob([bytes], { type: 'image/jpeg' })
      bytes.fill(0)
      const bitmap = await createImageBitmap(image)
      try {
        if (!active) return
        if (hidden()) return close()
        const context = picture.getContext('2d')
        if (!context) return setState('error')
        picture.width = bitmap.width
        picture.height = bitmap.height
        context.drawImage(bitmap, 0, 0)
        setState('viewing')
        viewed.current()
      } finally {
        bitmap.close()
      }
    }
    void display().catch(error => {
      if (!active) return
      console.warn('[PreuveVirement.tsx > display] Justificatif inaccessible', error instanceof Error ? error.name : typeof error)
      setState('error')
    })
    return () => {
      wipe()
      tabs.disconnect()
      clearTimeout(timeout)
      window.removeEventListener('pagehide', close)
      document.removeEventListener('visibilitychange', hide)
      document.removeEventListener('keydown', escape)
      roster?.removeEventListener('toggle', hide)
      row?.removeEventListener('submit', close)
    }
  }, [open, workshop, booking])

  useEffect(() => {
    if (state !== 'viewing') return
    // Une validation sur un autre appareil retire la pièce de la fiche.
    // Seule la liste est actualisée, sans retransmettre l’image.
    const check = window.setInterval(() => router.refresh(), 15_000)
    return () => window.clearInterval(check)
  }, [state, router])

  return <div className={styles.panel}>
    <strong>Justificatif reçu</strong>
    <button type="button" className={styles.action} aria-expanded={open} onClick={() => setState(open ? 'idle' : 'loading')}>
      {open ? 'Fermer le justificatif' : 'Voir le justificatif'}
    </button>
    {state === 'loading' && <p role="status">Ouverture du justificatif…</p>}
    {state === 'error' && <p role="alert">Justificatif inaccessible. Actualisez la fiche pour vérifier l’état du règlement.</p>}
    {open && <>
      <p>Vérifiez le montant, la date, la référence et le bénéficiaire. Une capture ne garantit pas la réception du virement.</p>
      <canvas ref={canvas} hidden={state !== 'viewing'} role="img" aria-label="Justificatif de virement" />
      <p>L’aperçu se ferme après une minute. La validation ou l’annulation supprime le justificatif du site.</p>
    </>}
  </div>
}
