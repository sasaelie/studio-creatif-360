'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { getAdminToken } from '@/lib/admin-session'
import { saveBankRecord } from '@/lib/bank-store'
import { validateBank } from '@/lib/bank-values'
import { validRequest } from '@/lib/ticket'

export type BankStatus = 'saved' | 'conflict' | 'invalid' | 'save-error'

function finish(status: BankStatus): never {
  redirect('/admin/virements?status=' + status)
}

function field(data: FormData, key: string, limit: number) {
  const entries = data.getAll(key)
  const value = entries[0]
  return entries.length === 1 && typeof value === 'string' && value.length <= limit ? value : ''
}

export async function saveBankAction(_previous: null, data: FormData): Promise<never> {
  let token: string | null
  try {
    token = await getAdminToken()
  } catch (error) {
    console.error('[actions.ts > saveBankAction] Vérification indisponible, type reçu', error instanceof Error ? error.name : typeof error)
    redirect('/admin?status=unavailable')
  }
  if (!token) redirect('/admin?status=session-expired')
  if (!(data instanceof FormData) || field(data, 'confirmed', 3) !== 'yes') finish('invalid')

  const revision = field(data, 'revision', 36)
  const details = validateBank({ beneficiary: field(data, 'beneficiary', 100), iban: field(data, 'iban', 64) })
  if (!validRequest(revision) || !details) finish('invalid')

  let result
  try {
    result = await saveBankRecord(token, details, revision)
  } catch (error) {
    console.error('[actions.ts > saveBankAction] Enregistrement non confirmé, type reçu', error instanceof Error ? error.name : typeof error)
    finish('save-error')
  }
  if (result === 'conflict') finish('conflict')
  revalidatePath('/admin/virements')
  revalidatePath('/admin/seances')
  revalidatePath('/reservation')
  revalidatePath('/')
  finish('saved')
}
