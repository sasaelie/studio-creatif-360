import 'server-only'
import { bankEnabled } from './bank-store'
import type { Payment } from './workshop-types'

export function paypalAccount() {
  const paypal = process.env.STUDIO_PAYPAL_ME ?? ''
  if (/^[a-zA-Z0-9]{1,20}$/.test(paypal)) return paypal
  if (paypal) console.error('[payment-options.ts > paypalAccount] Identifiant PayPal.Me invalide, longueur reçue', paypal.length)
  return ''
}

export async function paymentOptions() {
  const paypal = paypalAccount()
  const available: Payment[] = ['sur_place']
  if (await bankEnabled()) available.push('virement')
  if (paypal) available.push('paypal')
  return { available, paypal }
}
