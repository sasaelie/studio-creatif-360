import 'server-only'
import { bankEnabled } from './bank-store'
import { paypalEnabled } from './paypal-store'
import type { Payment } from './workshop-types'

export async function paymentOptions() {
  const [bank, paypal] = await Promise.all([bankEnabled(), paypalEnabled()])
  const available: Payment[] = ['sur_place']
  if (bank) available.push('virement')
  if (paypal) available.push('paypal')
  return { available }
}
