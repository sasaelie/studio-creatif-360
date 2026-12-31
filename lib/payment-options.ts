import 'server-only'
import type { Payment } from './workshop-types'

// Seules les coordonnées destinées aux participants peuvent quitter le serveur.
export function paymentOptions() {
  const iban = process.env.STUDIO_BANK_IBAN?.replace(/\s/g, '').toUpperCase() ?? ''
  const paypal = process.env.STUDIO_PAYPAL_ME ?? ''
  const available: Payment[] = ['sur_place']
  if (/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(iban)) available.push('virement')
  else if (iban) console.error('[payment-options.ts > paymentOptions] IBAN invalide, longueur reçue', iban.length)
  if (/^[a-zA-Z0-9]{1,20}$/.test(paypal)) available.push('paypal')
  else if (paypal) console.error('[payment-options.ts > paymentOptions] Identifiant PayPal.Me invalide, longueur reçue', paypal.length)
  return { available, iban: available.includes('virement') ? iban : '', paypal: available.includes('paypal') ? paypal : '' }
}
