'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { readTicket } from '@/app/reservation/billet/actions'
import { site } from '@/data/site'
import { formatSession, paymentLabels } from '@/lib/workshop-types'
import { observeDemoTicket, useTicketPath } from './demo-tickets'
import CoordonneesVirement from './CoordonneesVirement'
import PreuveVirement from './PreuveVirement'
import ReglementPaypal from './ReglementPaypal'
import { reference, type Ticket } from '@/lib/ticket'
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

// Partagé par le reçu du formulaire et la page de suivi. Tant que la demande
// est en attente, le formulaire de masquage et son canevas restent montés.
function useSuivi({ ticket, request, demo, viewing }: Props) {
  const [last, setLast] = useState<Ticket | 'missing'>()
  const [status, setStatus] = useState<'idle' | 'checking' | 'checked' | 'error'>('idle')
  const inFlight = useRef<symbol>()
  const refresh = useCallback(async (manual = false) => {
    if (demo || inFlight.current) return
    const operation = Symbol()
    inFlight.current = operation
    setStatus('checking')
    try {
      const current = await readTicket(request)
      if (inFlight.current !== operation) return
      if (current === 'unavailable') return setStatus('error')
      setLast(current)
      setStatus(manual ? 'checked' : 'idle')
    } catch (error) {
      if (inFlight.current !== operation) return
      console.warn('[Billet.tsx > useSuivi] Suivi indisponible', error instanceof Error ? error.name : typeof error)
      setStatus('error')
    } finally {
      if (inFlight.current === operation) inFlight.current = undefined
    }
  }, [demo, request])

  useEffect(() => {
    if (demo) return
    // La page du lien privé vient déjà de lire la réservation.
    if (!viewing) void refresh()
    const resume = () => {
      // Une réponse suspendue par le téléphone peut dater d’avant le paiement.
      if (document.hidden) inFlight.current = undefined
      else void refresh()
    }
    const restore = (event: PageTransitionEvent) => { if (event.persisted) resume() }
    document.addEventListener('visibilitychange', resume)
    window.addEventListener('focus', resume)
    window.addEventListener('pageshow', restore)
    return () => {
      inFlight.current = undefined
      document.removeEventListener('visibilitychange', resume)
      window.removeEventListener('focus', resume)
      window.removeEventListener('pageshow', restore)
    }
  }, [demo, refresh, viewing])
  return { current: demo ? ticket : last ?? ticket, refresh, status }
}

export default function Billet(props: Props) {
  const { request, demo, viewing } = props
  const { current, refresh, status } = useSuivi(props)
  const ticketPath = useTicketPath()
  const [origin, setOrigin] = useState('')
  const panel = useRef<HTMLElement>(null)
  useEffect(() => {
    setOrigin(window.location.origin)
    if (!viewing) panel.current?.focus()
  }, [viewing])
  if (current === 'missing') return <p role="alert">Réservation introuvable. Vérifiez le lien ou contactez l’atelier.</p>
  const ticket: Props['ticket'] = current
  const paid = ticket.paid
  const confirmed = ticket.payment === 'sur_place' || paid || ticket.price_cents === 0
  const code = demo && ticket.demoReference ? ticket.demoReference : reference(request)
  const { day, start, end, price } = formatSession(ticket)
  // Le fragment privé reste hors des requêtes HTTP de navigation et des liens de paiement.
  const link = origin + ticketPath(request, demo)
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
      {status === 'error' && <p role="alert">Actualisation impossible. Le dernier état connu est affiché. Si vous avez payé, ne recommencez pas.</p>}
      {!demo && ((viewing && !confirmed) || status === 'error') &&
        <button type="button" className={buttons.action} disabled={status === 'checking'} onClick={() => refresh(true)}>
          {status === 'error' ? 'Réessayer la vérification' : status === 'checking' ? 'Vérification en cours…' : 'Vérifier mon règlement'}
        </button>}
      {status === 'checked' && !confirmed && <p role="status">L’équipe n’a pas encore validé le règlement.</p>}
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
