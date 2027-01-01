'use client'

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { FileText } from 'lucide-react'
import type { DemoAct, Participant } from '@/lib/organiser'
import styles from './VirementOrganisateur.module.css'

type Props = {
  workshop: string
  person: Participant
  price: string
  act: DemoAct
}

function ApercuImage({ file }: { file: File }) {
  const [url, setUrl] = useState('')
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    const source = URL.createObjectURL(file)
    setUrl(source)
    return () => URL.revokeObjectURL(source)
  }, [file])

  if (failed) return <p role="alert">Image illisible. Demandez un autre justificatif.</p>
  return url && <img alt="Justificatif du virement d’essai" src={url} onError={() => setFailed(true)} />
}

function Justificatif({ person, price }: Pick<Props, 'person' | 'price'>) {
  const [open, setOpen] = useState(false)
  const { proof } = person
  if (!proof) return null
  return <div className={styles.document}>
    <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>
      <FileText size={17} aria-hidden="true" />
      {open ? 'Masquer le justificatif' : 'Voir le justificatif'}
    </button>
    {open && <figure className={styles.receipt} data-proof={proof.kind}>
      {proof.kind === 'image' ? <ApercuImage file={proof.file} /> : <>
        <strong>Virement fictif</strong>
        <b>{price}</b>
        <dl>
          <div><dt>De</dt><dd>{person.first_name} {person.last_name}</dd></div>
          <div><dt>Pour</dt><dd>StudioCreatif360 ASBL</dd></div>
          <div><dt>Communication</dt><dd>{person.reference}</dd></div>
        </dl>
      </>}
      <figcaption>Justificatif d’essai · Aucun transfert réel.</figcaption>
    </figure>}
  </div>
}

function Echeance({ deadline }: { deadline: number }) {
  const [late, setLate] = useState(() => Date.now() >= deadline)
  useEffect(() => {
    const remaining = deadline - Date.now()
    if (remaining <= 0) { setLate(true); return }
    const handle = window.setTimeout(() => setLate(true), remaining)
    return () => window.clearTimeout(handle)
  }, [deadline])
  const date = new Date(deadline)
  const formatted = date.toLocaleString('fr-BE', { timeZone: 'Europe/Brussels', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })
  return <p className={styles.due} data-late={late}>
    {late ? 'Rappel du ' : 'Rappel de vérification le '}{formatted}.
    {late && ' Vérifiez si le virement est arrivé. La place reste retenue.'}
  </p>
}

type Decision = 'request-proof' | 'reject'

function Motif({ person, workshop, act, decision, cancel }: Omit<Props, 'price'> & { decision: Decision; cancel: () => void }) {
  const [invalid, setInvalid] = useState(false)
  const rejecting = decision === 'reject'

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const field = event.currentTarget.elements.namedItem('reason') as HTMLTextAreaElement
    const reason = field.value.trim()
    if (!reason) {
      setInvalid(true)
      field.focus()
      return
    }
    act(workshop, person.id, { type: decision, reason })
  }

  return <form className={styles.decision} onSubmit={submit}>
    <p>{rejecting
      ? 'Le refus libère la place et transmet votre explication au participant dans la simulation.'
      : 'Précisez ce qui manque. La place reste retenue pendant la vérification.'}</p>
    <label>Motif pour le participant
      <textarea name="reason" required autoFocus rows={3} maxLength={240}
        onChange={() => setInvalid(false)} aria-invalid={invalid} />
    </label>
    {invalid && <p role="alert">Indiquez le motif de votre décision.</p>}
    <div>
      <button type="submit" data-refusal={rejecting}>{rejecting ? 'Confirmer le refus' : 'Envoyer la demande'}</button>
      <button type="button" onClick={cancel}>Annuler</button>
    </div>
  </form>
}

export default function VirementOrganisateur({ workshop, person, price, act, children }: Props & { children: ReactNode }) {
  const [decision, setDecision] = useState<Decision>()
  const request = useRef<HTMLButtonElement>(null)
  const refuse = useRef<HTMLButtonElement>(null)

  function cancel() {
    const target = decision === 'reject' ? refuse : request
    setDecision(undefined)
    requestAnimationFrame(() => target.current?.focus())
  }

  return <>
    {person.reviewAt && <Echeance key={person.reviewAt} deadline={person.reviewAt} />}
    {person.stage === 'requested' && <p className={styles.request}>Message transmis · {person.reason}</p>}
    <Justificatif person={person} price={price} />
    {!decision && children}
    {decision ? <Motif person={person} workshop={workshop} act={act} cancel={cancel} decision={decision} /> :
      <div className={styles.choices}>
        {person.stage !== 'requested' && <button type="button"
          ref={request} onClick={() => setDecision('request-proof')}>Demander un autre justificatif</button>}
        <button type="button" ref={refuse} onClick={() => setDecision('reject')}>Refuser la demande</button>
      </div>}
  </>
}
