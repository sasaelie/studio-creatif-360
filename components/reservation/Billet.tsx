'use client'

import { useEffect, useRef, useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { readTicket } from '@/app/reservation/billet/actions'
import { site } from '@/data/site'
import { formatSession, paymentLabels } from '@/lib/workshop-types'
import { observeDemoTicket } from './demo-tickets'
import CoordonneesVirement from './CoordonneesVirement'
import PreuveVirement from './PreuveVirement'
import ReglementPaypal from './ReglementPaypal'
import { reference, sampleHash, type Ticket } from '@/lib/ticket'
import buttons from '../ui/ActionLink.module.css'
import styles from './Billet.module.css'

type Props = {
  ticket: Ticket & { demoReference?: string }
  request: string
  demo?: boolean
  viewing?: boolean
}

function Reglement({ ticket, request }: Pick<Props, 'ticket' | 'request'>) {
  const code = reference(request)
  if (ticket.payment === 'paypal') return <ReglementPaypal request={request}
    cents={ticket.price_cents} price={formatSession(ticket).price} />
  if (ticket.payment === 'virement') return <>
    <CoordonneesVirement request={request} />
    <p>Faites le virement dans votre application bancaire. Nous confirmerons votre place après vérification. Si vous avez déjà payé, ne refaites pas le virement.</p>
    <PreuveVirement key={request} request={request} />
  </>
  return <p>Contactez l’atelier avec la référence {code} pour les modalités de règlement.</p>
}

export default function Billet({ ticket, request, demo, viewing }: Props) {
  const [origin, setOrigin] = useState('')
  const panel = useRef<HTMLElement>(null)
  useEffect(() => {
    setOrigin(window.location.origin)
    if (!viewing) panel.current?.focus()
  }, [viewing])
  const paid = ticket.paid
  const confirmed = ticket.payment === 'sur_place' || paid || ticket.price_cents === 0
  const code = demo && ticket.demoReference ? ticket.demoReference : reference(request)
  const { day, start, end, price } = formatSession(ticket)
  // Le fragment privé reste hors des requêtes HTTP de navigation et des liens de paiement.
  const link = origin + '/reservation/billet#' + (demo ? sampleHash(request) : request)
  return <article className={styles.ticket} ref={panel} tabIndex={-1} aria-label="Détails de la réservation">
    <div className={styles.stub}>
      <span>{demo ? 'Exemple sans valeur' : site.name} · {code}</span>
      <h3 role="status">{confirmed ? 'Votre place est réservée.' : 'En attente de confirmation'}</h3>
      <strong>{ticket.title} · {ticket.audience}</strong>
      <time dateTime={ticket.starts_at}>{day} · {start} – {end}</time>
      <p>{site.address[0]}, {site.address[1]}</p>
      <p>{price} · {paymentLabels[ticket.payment]}{paid && (ticket.payment === 'virement' && !demo ? ' · Règlement validé' : ' · Règlement reçu')}</p>
    </div>
    <div className={styles.bottom}>
      {confirmed ? <>
        {origin && <QRCodeSVG value={link} marginSize={4} size={216} level="M" fgColor="#292638" role="img"
          title="QR code pour consulter cette réservation" />}
        <p>{demo ? 'Envoi simulé. Le QR code reste valable dans ce navigateur tant que la simulation est ouverte.' : 'Gardez ce lien privé pour retrouver votre réservation sans compte.'}</p>
      </> : <>
        <p>La place est retenue. L’atelier doit vérifier le règlement avant de délivrer le QR code.</p>
        {!demo && <Reglement ticket={ticket} request={request} />}
      </>}
      {!viewing && origin && (confirmed || !demo) && <a className={buttons.action} href={link}
        target={demo ? '_blank' : undefined} rel={demo ? 'noopener noreferrer' : undefined}>
        {confirmed ? 'Ouvrir ma réservation' : 'Suivre ma réservation'}{demo && <span className="sr-only"> (nouvel onglet)</span>}
      </a>}
      {viewing && !confirmed && !demo && <button className={buttons.action} onClick={() => location.reload()}>Vérifier mon règlement</button>}
    </div>
  </article>
}

type Result = { value: Awaited<ReturnType<typeof readTicket>>; request: string; demo: boolean }

export function Consultation({ preview }: { preview: boolean }) {
  const [result, setResult] = useState<Result>()
  useEffect(() => {
    let version = 0
    let close: (() => void) | undefined
    async function refresh() {
      close?.()
      const current = ++version
      setResult(undefined)
      const request = location.hash.slice(1)
      const demo = request.startsWith('essai=')
      try {
        if (demo) {
          const id = request.slice(6)
          if (!preview) setResult({ value: 'missing', request: id, demo })
          else close = observeDemoTicket(id, value => {
            if (version === current) setResult({ value, request: id, demo })
          })
          return
        }
        const value = await readTicket(request)
        if (version === current) setResult({ value, request, demo })
      } catch (error) {
        console.error('[Billet.tsx > refresh] Réservation inaccessible, type reçu', error instanceof Error ? error.name : typeof error)
        if (version === current) setResult({ value: 'unavailable', request, demo })
      }
    }
    refresh()
    window.addEventListener('hashchange', refresh)
    return () => { version++; close?.(); window.removeEventListener('hashchange', refresh) }
  }, [preview])
  if (!result) return <p role="status">Ouverture de la réservation…</p>
  if (result.demo && result.value === 'missing') return <p role="alert">Réservation introuvable. La réservation a été annulée ou la simulation n’est plus ouverte dans ce navigateur.</p>
  if (result.value === 'missing') return <p role="alert">Réservation introuvable. Vérifiez le lien ou contactez l’atelier.</p>
  if (result.value === 'unavailable') return <p role="alert">La réservation est momentanément inaccessible. Réessayez dans quelques instants.</p>
  return <Billet key={result.request} ticket={result.value} request={result.request} demo={result.demo} viewing />
}
