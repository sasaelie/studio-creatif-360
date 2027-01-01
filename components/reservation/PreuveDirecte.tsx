'use client'

import { useEffect, useRef, useState } from 'react'
import type { ProofParty } from '@/app/reservation/preuve'
import PreuveMasquee from './PreuveMasquee'
import styles from './PreuveDirecte.module.css'

type Props = ProofParty & { onViewed?: () => void }

export default function PreuveDirecte(props: Props) {
  const participant = 'request' in props
  const [open, setOpen] = useState(false)
  const [notice, setNotice] = useState('')
  return <div className={styles.live}>
    {!open ? <>
      <p>{participant
        ? 'Aucune capture obligatoire. Pour montrer le virement plus tôt, convenez d’un moment avec l’équipe. Vous devrez être en ligne ensemble.'
        : 'Ouvrez le direct en même temps que le participant. Vérifiez le montant, la référence et le bénéficiaire. Aucune copie ne sera archivée sur le site.'}</p>
      {notice && <p role="status">{notice}</p>}
      <button type="button" onClick={() => { setOpen(true); setNotice('') }}>
        {participant ? 'Montrer mon virement en direct' : 'Voir une preuve en direct'}
      </button>
    </> : <Direct party={props} end={message => { setOpen(false); setNotice(message) }} />}
  </div>
}

function Direct({ party, end }: { party: Props; end: (message: string) => void }) {
  const [state, setState] = useState<'waiting' | 'ready' | 'sending' | 'viewing'>('waiting')
  const participant = 'request' in party
  const picture = useRef<HTMLCanvasElement>(null)
  const transmit = useRef<(data: Uint8Array) => Promise<void>>()
  const finish = useRef<(message: string) => void>()
  const control = useRef<HTMLButtonElement>(null)
  // Une instance correspond à une inscription et à une ouverture du direct.
  const initial = useRef({ party, end })

  useEffect(() => {
    const { party, end } = initial.current
    const receiver = 'booking' in party
    const controller = new AbortController()
    const canvas = picture.current
    const button = control.current
    const details = button?.closest('details')
    const clear = () => {
      controller.abort()
      transmit.current = undefined
      if (canvas) canvas.width = canvas.height = 0
      clearTimeout(timer)
    }
    function close(message = '') {
      if (controller.signal.aborted) return
      clear()
      end(message)
    }
    finish.current = close
    let timer = window.setTimeout(() => close('Direct terminé. Vous pouvez le rouvrir au besoin.'), 180000)
    const hide = () => close()
    const hidden = () => { if (receiver && document.hidden) hide() }
    const collapsed = () => { if (!details?.open) hide() }
    window.addEventListener('pagehide', hide)
    document.addEventListener('visibilitychange', hidden)
    details?.addEventListener('toggle', collapsed)
    button?.focus({ preventScroll: true })
    const access = receiver ? { workshop: party.workshop, booking: party.booking } : { request: party.request }
    void import('@/lib/live-proof').then(({ connectProof }) => connectProof(access, {
      onReady() { setState('ready') },
      async onImage(file) {
        const bitmap = await createImageBitmap(file)
        try {
          if (controller.signal.aborted || !canvas || document.hidden) return close()
          const context = canvas.getContext('2d')
          if (!context) throw new Error('Affichage indisponible.')
          canvas.width = bitmap.width
          canvas.height = bitmap.height
          context.drawImage(bitmap, 0, 0)
          setState('viewing')
          party.onViewed?.()
          clearTimeout(timer)
          timer = window.setTimeout(() => close('Justificatif effacé.'), 45000)
        } finally { bitmap.close() }
      },
      onShown() { close('L’équipe a vu la preuve. Vous recevrez un e-mail après validation de votre réservation.') },
      onClose: close,
    }, controller.signal)).then(send => { if (!controller.signal.aborted) transmit.current = send })
      .catch(() => close('Direct indisponible. L’équipe peut toujours vérifier le virement sur son compte.'))
    return () => {
      window.removeEventListener('pagehide', hide)
      document.removeEventListener('visibilitychange', hidden)
      details?.removeEventListener('toggle', collapsed)
      clear()
    }
  }, [])

  return <>
    <p role="status">{state === 'waiting' ? participant
      ? 'En attente de l’équipe. Le direct se ferme après 3 minutes.'
      : 'Prêt à recevoir une preuve pendant 3 minutes. Gardez cette page ouverte.'
      : state === 'viewing' ? 'L’image disparaît après 45 secondes ou dès que vous quittez cette page.'
      : state === 'sending' ? 'Vérification de la réception…'
      : 'L’équipe est connectée. Masquez vos données personnelles avant de montrer la capture.'}</p>
    {participant && state === 'ready' && <PreuveMasquee busy={false} onShow={async bytes => {
      if (!transmit.current) throw new Error('Direct indisponible.')
      setState('sending')
      await transmit.current(bytes)
    }} />}
    {!participant && <canvas ref={picture} hidden={state !== 'viewing'} aria-label="Justificatif en direct" />}
    <button ref={control} type="button" onClick={() => finish.current?.('Direct fermé.')}>Fermer et effacer</button>
  </>
}
