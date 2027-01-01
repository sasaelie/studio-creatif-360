'use client'

import { useEffect, useRef, useState } from 'react'
import { Check, Clock3, Copy, Landmark, Mail, MessageCircle, Wallet } from 'lucide-react'
import type { DemoAct } from '@/lib/demo-payment'
import type { DemoSession } from '@/lib/demo-sessions'
import type { Participant } from '@/lib/organiser'
import { reference } from '@/lib/ticket'
import { formatSession, paymentLabels } from '@/lib/workshop-types'
import JustificatifEssai from './JustificatifEssai'
import styles from './PaiementEssai.module.css'

type Props = {
  slot: DemoSession
  person: Participant
  act: DemoAct
  review: (registration: string) => void
  inline?: boolean
}

function Delai({ expiresAt }: { expiresAt: number }) {
  const remaining = () => Math.max(0, Math.ceil((expiresAt - Date.now()) / 1000))
  const [seconds, setSeconds] = useState(remaining)
  useEffect(() => {
    const timer = window.setInterval(() => setSeconds(remaining()), 1000)
    return () => window.clearInterval(timer)
  }, [expiresAt])
  return <span className={styles.timer} role="timer">
    <Clock3 size={16} aria-hidden="true" />
    Place retenue encore {Math.floor(seconds / 60)} min {String(seconds % 60).padStart(2, '0')} s
  </span>
}

function Communication({ code, transfer }: { code: string; transfer: boolean }) {
  const [copied, setCopied] = useState<'done' | 'manual'>()
  async function copy() {
    try {
      await navigator.clipboard.writeText(code)
      setCopied('done')
    } catch (error) {
      console.warn('[PaiementEssai.tsx > copy] Copie indisponible, type reçu', typeof error)
      setCopied('manual')
    }
  }
  return <div className={styles.communication}>
    <span>{transfer ? 'Communication' : 'Référence'}</span>
    <div><strong>{code}</strong>
      <button type="button" className={styles.text} onClick={copy} aria-label="Copier la référence">
        {copied === 'done' ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
        {copied === 'done' ? 'Copiée' : 'Copier'}
      </button>
    </div>
    {copied === 'manual' && <p role="status">Sélectionnez la référence pour la copier.</p>}
  </div>
}

function Contact({ code }: { code: string }) {
  return <div className={styles.contact}>
    <details>
      <summary><MessageCircle size={17} aria-hidden="true" />Contacter l’organisateur sur WhatsApp</summary>
      <p>Aperçu du message · Aucun envoi réel</p>
      <blockquote>Bonjour, voici le justificatif de mon virement pour la demande {code}.</blockquote>
      <p>Dans WhatsApp, joignez vous-même la capture en masquant votre solde et les autres opérations.</p>
    </details>
    <details>
      <summary><Mail size={17} aria-hidden="true" />Contacter l’organisateur par e-mail</summary>
      <p>Aperçu de l’e-mail · Aucun envoi réel</p>
      <blockquote>Justificatif de virement · {code}<br />Bonjour, vous trouverez en pièce jointe mon justificatif pour la demande {code}.</blockquote>
      <p>Pensez à joindre la preuve avant l’envoi.</p>
    </details>
  </div>
}

function SuiviVirement({ slot, person, act, review }: Props) {
  const requested = person.stage === 'requested'
  const sent = person.stage === 'proof'
  const deadline = person.reviewAt && new Date(person.reviewAt).toLocaleString('fr-BE', {
    day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Brussels',
  })
  const code = person.reference ?? reference(person.id)
  return <>
    <div className={styles.status} data-proof={sent} role="status">
      <strong>{requested ? 'Nouveau justificatif demandé' : sent ? 'Justificatif transmis' : 'Virement simulé accepté.'}</strong>
      {sent ? <>
        <p>Votre réservation est en attente de confirmation par l’organisateur.</p>
        <p>Vous recevrez votre QR code dès que l’atelier aura vérifié le paiement.</p>
        {deadline && <p className={styles.deadline}>Vérification prévue le {deadline}.</p>}
      </> : <>
        {requested && <p>{person.reason}</p>}
        <p>{requested ? 'Joignez un nouveau fichier pour reprendre la vérification.' :
          'Pour transmettre votre demande à l’atelier, joignez puis envoyez votre justificatif.'}</p>
        {person.expiresAt && <Delai expiresAt={person.expiresAt} />}
      </>}
    </div>
    {sent ? <>
      <button className={styles.secondary} type="button" onClick={() => review(person.id)}>Voir la demande côté organisateur</button>
      <Contact code={code} />
    </> : <>
      <JustificatifEssai key={person.id} workshop={slot.id} registration={person.id}
        code={code} price={formatSession(slot).price} act={act} />
      {!requested && <button className={styles.text} type="button"
        onClick={() => act(slot.id, person.id, { type: 'abandon' })}>Abandonner la demande</button>}
    </>}
  </>
}

export default function PaiementEssai({ slot, person, act, review, inline }: Props) {
  const { stage, payment } = person
  const transfer = payment === 'virement'
  const declared = stage === 'declared' || stage === 'proof' || stage === 'requested'
  const pending = stage === 'paypal_pending'
  const { day, start, end, price } = formatSession(slot)
  const code = person.reference ?? reference(person.id)
  const alternatives = slot.payments?.filter(mode => mode !== payment) ?? []
  const panel = useRef<HTMLElement>(null)

  useEffect(() => {
    if (inline || !panel.current) return
    panel.current.focus({ preventScroll: true })
    panel.current.scrollIntoView({ block: 'start' })
  }, [inline, person.id, stage, payment])

  return <article ref={panel} tabIndex={-1} aria-label="Paiement d’essai" className={styles.panel}
    data-checkout="" data-stage={stage} data-method={payment}>
    <header className={styles.header}>
      <span className={styles.tag}>
        {transfer ? <Landmark size={17} aria-hidden="true" /> : <Wallet size={17} aria-hidden="true" />}
        {transfer ? 'Virement bancaire' : 'PayPal'} · Simulation
      </span>
      <div className={styles.heading}>
        <h3>{slot.title}</h3>
        <strong>{price}</strong>
      </div>
      <time dateTime={slot.starts_at}>{day} · <span>{start} – {end}</span></time>
      <span>{person.first_name} {person.last_name} · {slot.audience}</span>
    </header>
    <div className={styles.content}>
      {declared ? <>
        <span className={styles.reference}>Référence · {code}</span>
        <SuiviVirement slot={slot} person={person} act={act} review={review} />
      </> : <>
        {transfer && <div>
          <strong>Compte fictif du Studio</strong>
          <p>IBAN · BE00 0000 0000 0000</p>
        </div>}
        <Communication key={code} code={code} transfer={transfer} />
        {stage === 'failed' && <p className={styles.error} role="alert">
          Le virement a échoué. Vos informations sont conservées. {alternatives.length
            ? 'Réessayez ou changez de moyen de paiement.' : 'Vous pouvez réessayer.'}
        </p>}
        {pending ? <div role="status" className={styles.status}>
          <strong>En attente de PayPal</strong>
          <p>Votre place reste retenue jusqu’à la réponse de PayPal. Vous pouvez simuler cette réponse ici.</p>
        </div> : <div className={styles.hold}>
          {person.expiresAt && <Delai expiresAt={person.expiresAt} />}
          <p>Votre réservation reste à confirmer. Aucun débit réel.</p>
        </div>}
        <div className={styles.choices}>
          {transfer ? <>
            <button type="button" className={styles.main} onClick={() => act(slot.id, person.id, { type: 'transfer' })}>
              Simuler un virement accepté
            </button>
            <button type="button" className={styles.secondary} onClick={() => act(slot.id, person.id, { type: 'failure' })}>
              Simuler un échec
            </button>
          </> : <>
            <button type="button" className={styles.main} onClick={() => act(slot.id, person.id, { type: 'paypal-success' })}>
              Simuler un paiement confirmé
            </button>
            {!pending && <button type="button" className={styles.secondary} onClick={() => act(slot.id, person.id, { type: 'paypal-pending' })}>
              Simuler un paiement en attente
            </button>}
            <button type="button" className={styles.secondary} onClick={() => act(slot.id, person.id, { type: 'paypal-refused' })}>
              Simuler un refus
            </button>
          </>}
        </div>
        {!pending && alternatives.length > 0 && <details className={styles.alternatives} key={payment}>
          <summary>Changer de moyen de paiement</summary>
          {alternatives.map(mode => <button key={mode} type="button" className={styles.secondary}
            onClick={() => act(slot.id, person.id, { type: 'change', payment: mode })}>
            {mode === 'sur_place' ? 'Confirmer sur place' : paymentLabels[mode]}
          </button>)}
        </details>}
        <div className={styles.exit}>
          <button type="button" className={styles.text} onClick={() => act(slot.id, person.id, { type: 'abandon' })}>Abandonner le paiement</button>
          {!pending && <button type="button" className={styles.text} onClick={() => act(slot.id, person.id, { type: 'expire' })}>Simuler l’expiration</button>}
        </div>
      </>}
    </div>
  </article>
}
