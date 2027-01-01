'use client'

import { useEffect, useRef, useState } from 'react'
import { Check, Clock3, Copy, Landmark, Mail, MessageCircle, Wallet } from 'lucide-react'
import { site } from '@/data/site'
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

const exampleIban = 'BE00 0000 0000 0000'

function CopyField({ label, value, copyLabel, plain = value }: {
  label: string; value: string; copyLabel: string; plain?: string
}) {
  const [copied, setCopied] = useState<'done' | 'manual'>()
  useEffect(() => {
    if (copied !== 'done') return
    const timeout = window.setTimeout(() => setCopied(undefined), 2200)
    return () => window.clearTimeout(timeout)
  }, [copied])
  async function copy() {
    try {
      await navigator.clipboard.writeText(plain)
      setCopied('done')
    } catch (error) {
      console.warn('[PaiementEssai.tsx > copy] Copie indisponible, type reçu', typeof error)
      setCopied('manual')
    }
  }
  return <div className={styles.copyField}>
    <div><span>{label}</span><strong>{value}</strong></div>
    <button type="button" aria-label={copyLabel} title={copyLabel} onClick={copy} data-copied={copied === 'done'}>
      {copied === 'done' ? <Check size={18} aria-hidden="true" /> : <Copy size={17} aria-hidden="true" />}
    </button>
    <span role="status" className={copied === 'manual' ? undefined : 'sr-only'}>
      {copied === 'done' ? label + ' · Copié' : copied === 'manual' ? 'Sélectionnez le texte pour le copier.' : ''}
    </span>
  </div>
}

function VirementExterne({ slot, person, act }: Pick<Props, 'slot' | 'person' | 'act'>) {
  const code = person.reference ?? reference(person.id)
  return <>
    <div className={styles.bank}>
      <h4>Dans votre application bancaire</h4>
      <p>Virement instantané ou classique, gardez une capture du reçu de votre banque.</p>
      <div className={styles.account}>
        <p>Coordonnées fictives · Ne faites aucun virement.</p>
        <CopyField label="Bénéficiaire" value={site.legalName} copyLabel="Copier le bénéficiaire" />
        <CopyField label="IBAN" value={exampleIban} plain={exampleIban.replaceAll(' ', '')} copyLabel="Copier l’IBAN" />
        <CopyField label="Communication" value={code} copyLabel="Copier la communication" />
      </div>
    </div>
    <div className={styles.bank}>
      <h4>Votre justificatif</h4>
      <p>Envoyez la capture dès que vous avez fait le virement, même si les fonds arrivent dans quelques jours.</p>
      {person.expiresAt && <Delai expiresAt={person.expiresAt} />}
    </div>
    <JustificatifEssai key={person.id} workshop={slot.id} registration={person.id}
      code={code} price={formatSession(slot).price} act={act} />
  </>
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
  const code = person.reference ?? reference(person.id)
  if (person.stage === 'requested') return <>
    <div className={styles.status} role="status">
      <strong>Nouveau justificatif demandé</strong>
      <p>{person.reason}</p>
      <p>Joignez un nouveau reçu du même virement. Votre place reste retenue.</p>
    </div>
    <JustificatifEssai key={person.id} workshop={slot.id} registration={person.id}
      code={code} price={formatSession(slot).price} act={act} />
  </>
  return <>
    <div className={styles.status} data-proof="true" role="status">
      <strong>Justificatif transmis</strong>
      <p>Votre réservation est en attente de confirmation par l’organisateur.</p>
      <p>Votre place reste retenue pendant le délai bancaire. Vous recevrez votre QR code dès que l’atelier aura vérifié la réception des fonds.</p>
    </div>
    <button className={styles.secondary} type="button" onClick={() => review(person.id)}>Voir la demande côté organisateur</button>
    <Contact code={code} />
  </>
}

export default function PaiementEssai({ slot, person, act, review, inline }: Props) {
  const { stage, payment } = person
  const transfer = payment === 'virement'
  const submitted = stage === 'proof' || stage === 'requested'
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
      {submitted ? <>
        <span className={styles.reference}>Référence · {code}</span>
        <SuiviVirement slot={slot} person={person} act={act} review={review} />
      </> : <>
        {transfer ? <VirementExterne slot={slot} person={person} act={act} /> : <>
          <CopyField key={code} label="Référence" value={code} copyLabel="Copier la référence" />
          {pending ? <div role="status" className={styles.status}>
            <strong>En attente de PayPal</strong>
            <p>Votre place reste retenue jusqu’à la réponse de PayPal. Vous pouvez simuler cette réponse ici.</p>
          </div> : <div className={styles.hold}>
            {person.expiresAt && <Delai expiresAt={person.expiresAt} />}
            <p>Votre réservation reste à confirmer. Aucun débit réel.</p>
          </div>}
          <div className={styles.choices}>
            <button type="button" className={styles.main} onClick={() => act(slot.id, person.id, { type: 'paypal-success' })}>
              Simuler un paiement confirmé
            </button>
            {!pending && <button type="button" className={styles.secondary} onClick={() => act(slot.id, person.id, { type: 'paypal-pending' })}>
              Simuler un paiement en attente
            </button>}
            <button type="button" className={styles.secondary} onClick={() => act(slot.id, person.id, { type: 'paypal-refused' })}>
              Simuler un refus
            </button>
          </div>
        </>}
        {!pending && alternatives.length > 0 && <details className={styles.alternatives} key={payment}>
          <summary>Changer de moyen de paiement</summary>
          {alternatives.map(mode => <button key={mode} type="button" className={styles.secondary}
            onClick={() => act(slot.id, person.id, { type: 'change', payment: mode })}>
            {mode === 'sur_place' ? 'Confirmer sur place' : paymentLabels[mode]}
          </button>)}
        </details>}
        <div className={styles.exit}>
          <button type="button" className={styles.text} onClick={() => act(slot.id, person.id, { type: 'abandon' })}>Abandonner le paiement</button>
          {!transfer && !pending && <button type="button" className={styles.text} onClick={() => act(slot.id, person.id, { type: 'expire' })}>Simuler l’expiration</button>}
        </div>
      </>}
    </div>
  </article>
}
