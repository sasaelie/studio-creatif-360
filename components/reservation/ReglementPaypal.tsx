'use client'

import { useEffect, useState } from 'react'
import { readPaypalPayment } from '@/app/reservation/billet/actions'
import { paypalLink } from '@/lib/paypal'
import { reference } from '@/lib/ticket'
import { CopyField } from './CoordonneesVirement'
import buttons from '../ui/ActionLink.module.css'
import styles from './CoordonneesVirement.module.css'

type Payment = Awaited<ReturnType<typeof readPaypalPayment>>

export default function ReglementPaypal({ request, cents, price }: { request: string; cents: number; price: string }) {
  const [result, setResult] = useState<{ request: string; payment: Payment }>()
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let active = true
    readPaypalPayment(request).catch(() => null).then(payment => {
      if (active) setResult({ request, payment })
    })
    return () => { active = false }
  }, [request, attempt])
  if (result?.request !== request) return <p role="status">Vérification du règlement…</p>
  const { payment } = result
  if (!payment || payment.cents !== cents) return <>
    <p role="alert">Lien de paiement indisponible. Si vous avez payé, ne recommencez pas. Consultez le suivi de votre réservation ou contactez l’atelier.</p>
    <button className={buttons.action} onClick={() => { setResult(undefined); setAttempt(value => value + 1) }}>Réessayer</button>
  </>
  return <>
    <section className={styles.account} aria-label="Règlement PayPal">
      <p>Vérifiez le profil <strong>@{payment.handle}</strong> et le montant de <strong>{price}</strong> dans PayPal. Ajoutez cette référence au message de paiement.</p>
      <CopyField label="Référence" value={reference(request)} copyLabel="Copier la référence" inline />
    </section>
    {payment.live ? <a className={buttons.action} target="_blank" rel="noopener noreferrer"
      href={paypalLink(payment.handle, payment.cents)}>
      Régler {price} sur PayPal<span className="sr-only"> (nouvel onglet)</span>
    </a> : <p>Simulation · Aucun paiement réel sur cet aperçu.</p>}
    <p>Si vous avez déjà payé, attendez l’e-mail de confirmation de l’atelier.</p>
  </>
}
