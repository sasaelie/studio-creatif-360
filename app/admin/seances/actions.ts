'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { site } from '@/data/site'
import { workshopAdmin, workshopDates, workshopRpc } from '@/lib/admin-workshops'

export type WorkshopStatus = 'created' | 'closed' | 'opened' | 'released' | 'invalid' | 'conflict' | 'error'

function finish(status: WorkshopStatus): never {
  if (status === 'created' || status === 'closed' || status === 'opened' || status === 'released') {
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

function readPrice(price: string): number | null {
  // Convertir les chiffres directement en centimes évite les arrondis binaires.
  const parts = /^(\d{1,3})(?:[,.](\d{1,2}))?$/.exec(price)
  if (!parts) return null
  const cents = Number(parts[1]) * 100 + Number((parts[2] ?? '').padEnd(2, '0'))
  return cents <= 50000 ? cents : null
}

function validDate(date: string): boolean {
  const { minimum, maximum } = workshopDates()
  return /^\d{4}-\d{2}-\d{2}$/.test(date) && date >= minimum && date <= maximum &&
    Number.isFinite(Date.parse(date)) && new Date(date).toISOString().slice(0, 10) === date
}

function invalid(reason: string): never {
  console.warn('[actions.ts > invalid] Séance non modifiée, motif reçu', reason)
  finish('invalid')
}

export async function publishWorkshop(data: FormData): Promise<void> {
  const client = await workshopAdmin()
  const title = field(data, 'title')
  const audience = field(data, 'audience')
  const date = field(data, 'date')
  const time = field(data, 'time')
  const minutes = field(data, 'minutes')
  const capacity = field(data, 'capacity')
  const price = readPrice(field(data, 'price'))
  if (title.length < 3 || title.length > 100 || /[\x00-\x1f]/.test(title)) invalid('titre')
  if (audience !== 'enfants' && audience !== 'adultes') invalid('public')
  if (!validDate(date) || !/^\d{2}:[0-5]\d$/.test(time) || time < '08:00' || time > '21:00') invalid('date ou heure')
  if (!/^\d{2,3}$/.test(minutes) || Number(minutes) < 30 || Number(minutes) > 240) invalid('durée')
  if (!/^[1-9]\d?$/.test(capacity) || Number(capacity) > site.groupCapacity) invalid('capacité')
  if (price === null) invalid('tarif')

  // La base tranche les chevauchements et les heures passées, en heure de Bruxelles.
  const result = await workshopRpc(client, 'studio_create_workshop', {
    p_title: title, p_audience: audience, p_start_local: date + 'T' + time,
    p_minutes: Number(minutes), p_capacity: Number(capacity), p_price_cents: price,
  })
  if (result === 'created') finish('created')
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
  if (!uuid.test(id) || (action !== 'open' && action !== 'close' && action !== 'release')) invalid('séance ou opération')
  const booking = action === 'release' ? field(data, 'booking') : null
  if (booking !== null && (!uuid.test(booking) || field(data, 'confirm') !== 'yes')) invalid('confirmation du retrait')
  const result = await workshopRpc(client, 'studio_manage_workshop', {
    p_id: id, p_action: action, p_booking: booking,
  })
  if (result === 'updated') finish(action === 'release' ? 'released' : action === 'open' ? 'opened' : 'closed')
  if (result === 'invalid') invalid('opération refusée')
  if (result === 'conflict') {
    console.warn('[actions.ts > manageWorkshop] Réouverture refusée, statut reçu', result)
    finish('conflict')
  }
  console.error('[actions.ts > manageWorkshop] Réponse inattendue, type reçu', typeof result)
  finish('error')
}
