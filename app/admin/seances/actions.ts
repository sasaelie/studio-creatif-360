'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { paymentOptions } from '@/lib/payment-options'
import { readSeries } from '@/lib/series'
import { workshopAdmin, workshopDates, workshopRpc } from '@/lib/admin-workshops'

export type WorkshopStatus = 'created' | 'closed' | 'opened' | 'released' | 'invalid' | 'conflict' | 'error' | 'draft' | 'paid'

function finish(status: WorkshopStatus): never {
  if (!['invalid', 'conflict', 'error'].includes(status)) {
    revalidatePath('/admin/seances')
    revalidatePath('/')
    revalidatePath('/reservation')
  }
  redirect('/admin/seances?status=' + status)
}

function field(data: FormData, name: string): string {
  const entries = data instanceof FormData ? data.getAll(name) : []
  if (entries.length === 1 && typeof entries[0] === 'string') return entries[0].trim()
  console.warn('[actions.ts > field] Champ manquant, multiple ou mal formé, nom reçu', name)
  return ''
}

function invalid(reason: string): never {
  console.warn('[actions.ts > invalid] Séance non modifiée, motif reçu', reason)
  finish('invalid')
}

export async function publishWorkshop(data: FormData): Promise<void> {
  const client = await workshopAdmin()
  const series = readSeries(data, workshopDates(), paymentOptions().available)
  if (!series) invalid('paramètres de l’atelier')
  const { title, audience, date, time, minutes, capacity, priceCents, count, payments, closed } = series
  // Le serveur publie toute la série dans la même transaction, y compris au changement d’heure.
  const simple = count === 1 && !closed && payments.length === 1 && payments[0] === 'sur_place'
  const result = await workshopRpc(client, simple ? 'studio_create_workshop' : 'studio_create_series', {
    p_title: title, p_audience: audience, p_start_local: date + 'T' + time,
    p_minutes: minutes, p_capacity: capacity, p_price_cents: priceCents,
    ...(!simple && { p_count: count, p_closed: closed, p_payments: payments }),
  })
  if (result === 'created') finish(closed ? 'draft' : 'created')
  if (result === 'invalid' || result === 'conflict') {
    console.warn('[actions.ts > publishWorkshop] Publication refusée, statut reçu', result)
    finish(result)
  }
  console.error('[actions.ts > publishWorkshop] Réponse inattendue, type reçu', typeof result)
  finish('error')
}

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export async function manageWorkshop(data: FormData): Promise<void> {
  const client = await workshopAdmin()
  const id = field(data, 'id')
  const action = field(data, 'action')
  if (!uuid.test(id) || !['open','close','release','paid'].includes(action)) invalid('séance ou opération')
  const booking = action === 'release' || action === 'paid' ? field(data, 'booking') : null
  if (booking !== null && (!uuid.test(booking) || field(data, 'confirm') !== 'yes')) invalid('confirmation du retrait')
  const result = await workshopRpc(client, action === 'paid' ? 'studio_mark_paid' : 'studio_manage_workshop', {
    p_id: id, ...(action !== 'paid' && { p_action: action }), p_booking: booking,
  })
  if (result === 'updated' && action === 'paid') finish('paid')
  if (result === 'updated') finish(action === 'release' ? 'released' : action === 'open' ? 'opened' : 'closed')
  if (result === 'invalid') invalid('opération refusée')
  if (result === 'conflict') {
    console.warn('[actions.ts > manageWorkshop] Réouverture refusée, statut reçu', result)
    finish('conflict')
  }
  console.error('[actions.ts > manageWorkshop] Réponse inattendue, type reçu', typeof result)
  finish('error')
}
