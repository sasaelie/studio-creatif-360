'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { getAdminToken } from '@/lib/admin-session'
import { parsePaypalMe } from '@/lib/paypal'
import { savePaypalRecord } from '@/lib/paypal-store'
import { validRequest } from '@/lib/ticket'

export type PaypalStatus = 'saved' | 'disabled' | 'invalid' | 'conflict' | 'save-error'

function finish(status: PaypalStatus): never {
  redirect('/admin/paypal?status=' + status)
}

function field(data: FormData, key: string, limit: number) {
  const entries = data.getAll(key)
  const value = entries[0]
  return entries.length === 1 && typeof value === 'string' && value.length <= limit ? value : ''
}

export async function savePaypalAction(_previous: null, data: FormData): Promise<never> {
  let token
  try {
    token = await getAdminToken()
  } catch (error) {
    console.error('[actions.ts > savePaypalAction] Session indisponible, type reçu', error instanceof Error ? error.name : typeof error)
    redirect('/admin?status=unavailable')
  }
  if (!token) redirect('/admin?status=session-expired')
  if (!(data instanceof FormData)) finish('invalid')

  const revision = field(data, 'revision', 36)
  const operation = field(data, 'operation', 7)
  if (!validRequest(revision)) finish('invalid')

  // Une saisie vide ou invalide ne doit jamais désactiver le moyen de paiement.
  let handle: string | null
  if (operation === 'save' && field(data, 'confirmed', 3) === 'yes') {
    handle = parsePaypalMe(field(data, 'paypal', 100))
    if (!handle) finish('invalid')
  } else if (operation === 'disable' && !data.has('paypal') && field(data, 'confirmed', 7) === 'disable') {
    handle = null
  } else finish('invalid')

  let result
  try {
    result = await savePaypalRecord(token, handle, revision)
  } catch (error) {
    console.error('[actions.ts > savePaypalAction] Écriture non confirmée, type reçu', error instanceof Error ? error.name : typeof error)
    finish('save-error')
  }
  if (result === 'conflict') finish('conflict')
  revalidatePath('/admin/paypal')
  revalidatePath('/admin/seances')
  revalidatePath('/reservation')
  revalidatePath('/')
  finish(handle ? 'saved' : 'disabled')
}
