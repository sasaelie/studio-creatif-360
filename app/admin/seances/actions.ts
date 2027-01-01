'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { paymentOptions } from '@/lib/payment-options'
import { addDays, readChange, readSchedule } from '@/lib/series'
import { validRequest } from '@/lib/ticket'
import { notifyPayment } from '@/lib/booking-notifications'
import { isSeriesSummary, workshopAdmin, workshopDates, workshopRpc } from '@/lib/admin-workshops'
import type { SeriesResult, SeriesSummary } from '@/lib/organiser'

export type WorkshopStatus = 'created' | 'closed' | 'opened' | 'released' | 'invalid' | 'conflict' | 'error' | 'draft' | 'paid' | 'paid-email' | 'paid-manual' | 'deleted'

function finish(status: WorkshopStatus, day?: string): never {
  if (!['invalid', 'conflict', 'error'].includes(status)) {
    revalidatePath('/admin/seances')
    revalidatePath('/')
    revalidatePath('/reservation')
  }
  const params = new URLSearchParams({ status })
  if (day && /^\d{4}-\d{2}-\d{2}$/.test(day)) params.set('jour', day)
  redirect('/admin/seances?' + params)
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
  const series = readSchedule(data, workshopDates(), (await paymentOptions()).available)
  if (!series?.length) invalid('paramètres de l’atelier')
  const { title, audience, date, time, minutes, capacity, priceCents, count, payments, closed } = series[0]
  const common = { p_title: title, p_audience: audience, p_capacity: capacity, p_price_cents: priceCents }
  // Toutes les dates sont vérifiées dans la même transaction, y compris les semaines suivantes.
  const simple = count === 1 && !closed && payments.length === 1 && payments[0] === 'sur_place'
  const result = series.length > 1
    ? await workshopRpc(client, 'studio_create_schedule', {
      ...common, p_closed: closed, p_payments: payments,
      p_slots: series.flatMap(slot => Array.from({ length: slot.count }, (_, index) => ({
        date: addDays(slot.date, index * 7), time: slot.time, minutes: slot.minutes,
      }))),
    })
    : await workshopRpc(client, simple ? 'studio_create_workshop' : 'studio_create_series', {
      ...common, p_start_local: date + 'T' + time, p_minutes: minutes,
      ...(!simple && { p_count: count, p_closed: closed, p_payments: payments }),
    })
  if (result === 'created') finish(closed ? 'draft' : 'created', date)
  if (result === 'invalid' || result === 'conflict') {
    console.warn('[actions.ts > publishWorkshop] Publication refusée, statut reçu', result)
    finish(result)
  }
  console.error('[actions.ts > publishWorkshop] Réponse inattendue, type reçu', typeof result)
  finish('error')
}

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// L’agenda ne montre que 30 jours d’historique. Demander la série entière à la base.
export async function loadSeries(id: string): Promise<SeriesSummary | null> {
  const client = await workshopAdmin()
  if (typeof id !== 'string' || !uuid.test(id)) return null
  const summary = await workshopRpc(client, 'studio_series_summary', { p_id: id })
  if (isSeriesSummary(summary)) return summary
  console.warn('[actions.ts > loadSeries] Récapitulatif indisponible, type reçu', typeof summary)
  return null
}

export async function manageSeries(id: string, version: string, data: FormData): Promise<SeriesResult> {
  const client = await workshopAdmin()
  if (typeof id !== 'string' || !uuid.test(id) || typeof version !== 'string' || !/^[a-f0-9]{64}$/.test(version)) return 'invalid'
  const change = readChange(data, workshopDates(), (await paymentOptions()).available)
  if (!change) return 'invalid'
  const result = await workshopRpc(client, 'studio_manage_series', {
    p_id: id, p_version: version, p_action: change.action, p_changes: change.changes,
  })
  if (result === 'updated' || result === 'changed') {
    revalidatePath('/admin/seances')
    revalidatePath('/')
    revalidatePath('/reservation')
    return result
  }
  if (result === 'invalid' || result === 'booked' || result === 'conflict') return result
  console.error('[actions.ts > manageSeries] Réponse inattendue, type reçu', typeof result)
  return 'error'
}

export async function deleteSeries(id: string, version: string, day: string, confirmed: boolean): Promise<'changed' | 'error'> {
  const client = await workshopAdmin()
  if (typeof id !== 'string' || !uuid.test(id) || typeof version !== 'string' || !/^[a-f0-9]{64}$/.test(version) ||
      typeof day !== 'string' || confirmed !== true) return 'error'
  const result = await workshopRpc(client, 'studio_delete_series', { p_id: id, p_version: version, p_confirm: confirmed })
  if (result === 'deleted') finish('deleted', day)
  if (result === 'changed') return 'changed'
  console.warn('[actions.ts > deleteSeries] Suppression non confirmée, type reçu', typeof result)
  return 'error'
}

export async function loadTicket(id: string, registration: string): Promise<string | null> {
  const client = await workshopAdmin()
  if (!uuid.test(id) || !uuid.test(registration)) {
    console.warn('[actions.ts > loadTicket] Identifiants invalides, types reçus', typeof id, typeof registration)
    return null
  }
  const token = await workshopRpc(client, 'studio_admin_ticket', { p_id: id, p_booking: registration })
  if (typeof token === 'string' && validRequest(token)) return token
  console.warn('[actions.ts > loadTicket] Réservation inaccessible, résultat reçu', token === null ? 'absent' : typeof token)
  return null
}

export async function manageWorkshop(data: FormData): Promise<void> {
  const client = await workshopAdmin()
  const id = field(data, 'id')
  const action = field(data, 'action')
  const day = field(data, 'day')
  if (!uuid.test(id) || !['open','close','release','paid'].includes(action)) invalid('séance ou opération')
  const booking = action === 'release' || action === 'paid' ? field(data, 'booking') : null
  if (booking !== null && (!uuid.test(booking) || field(data, 'confirm') !== 'yes')) invalid('confirmation de l’opération')
  const result = await workshopRpc(client, action === 'paid' ? 'studio_mark_paid' : 'studio_manage_workshop', {
    p_id: id, ...(action !== 'paid' && { p_action: action }), p_booking: booking,
  })
  if (result === 'updated' && action === 'paid' && booking) {
    const delivery = await notifyPayment(client, id, booking)
    if (delivery === 'accepted') finish('paid-email', day)
    if (delivery === 'manual') finish('paid-manual', day)
    finish('paid', day)
  }
  if (result === 'updated') finish(action === 'release' ? 'released' : action === 'open' ? 'opened' : 'closed', day)
  if (result === 'invalid') invalid('opération refusée')
  if (result === 'conflict') {
    console.warn('[actions.ts > manageWorkshop] Réouverture refusée, statut reçu', result)
    finish('conflict')
  }
  console.error('[actions.ts > manageWorkshop] Réponse inattendue, type reçu', typeof result)
  finish('error')
}
