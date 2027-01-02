import 'server-only'
import { validCourseDetails } from './course-details'
import { redirect } from 'next/navigation'
import { getAdminToken } from './admin-session'
import { studioScope } from './studio-scope'
import { studioClient } from './studio-supabase'
import { isPayment } from './workshop-types'
import type { AdminWorkshop, SeriesSummary } from './organiser'
import { seriesDates } from './series'

export async function workshopAdmin() {
  let token: string | null
  try {
    token = await getAdminToken()
  } catch (error) {
    console.error('[admin-workshops.ts > workshopAdmin] Vérification indisponible, type reçu', error instanceof Error ? error.name : typeof error)
    redirect('/admin?status=unavailable')
  }
  if (!token) redirect('/admin')
  return studioClient(token)
}

type AdminClient = Awaited<ReturnType<typeof workshopAdmin>>
type WorkshopRpc = 'studio_admin_proofs' | 'studio_admin_workshops' | 'studio_create_course' | 'studio_manage_workshop' | 'studio_mark_paid'
  | 'studio_admin_ticket' | 'studio_admin_confirmation' | 'studio_series_summary' | 'studio_delete_series' | 'studio_manage_series'

export function isSeriesSummary(data: unknown): data is SeriesSummary {
  const summary = data as Partial<SeriesSummary> | null
  return Boolean(summary && typeof summary.version === 'string' && /^[a-f0-9]{64}$/.test(summary.version) &&
    Array.isArray(summary.dates) && summary.dates.length > 0 && summary.dates.every(slot =>
      slot && typeof slot.starts_at === 'string' && Number.isFinite(Date.parse(slot.starts_at)) &&
      Number.isInteger(slot.minutes) && slot.minutes > 0 && Number.isInteger(slot.bookings) &&
      Number.isInteger(slot.paid) && slot.paid >= 0 && slot.paid <= slot.bookings))
}

export async function workshopRpc(client: AdminClient, name: WorkshopRpc, params: Record<string, unknown> = {}): Promise<unknown> {
  try {
    const { error, data } = await client.rpc(name, { ...params, p_scope: studioScope() })
    if (!error) return data
    // Un message de contrainte peut contenir des coordonnées. Seul le code est utile ici.
    console.error('[admin-workshops.ts > workshopRpc] Opération refusée, fonction et code reçus', name, error.code)
  } catch (error) {
    console.error('[admin-workshops.ts > workshopRpc] Opération indisponible, fonction et type reçus', name, error instanceof Error ? error.name : typeof error)
  }
  return null
}

function isWorkshop(row: AdminWorkshop): boolean {
  return Boolean(row && validCourseDetails(row) && typeof row.id === 'string' && typeof row.title === 'string' &&
    (row.audience === 'enfants' || row.audience === 'adultes') && typeof row.closed === 'boolean' &&
    (row.series_id === undefined || typeof row.series_id === 'string') &&
    (row.draft === undefined || typeof row.draft === 'boolean') &&
    typeof row.starts_at === 'string' && Number.isFinite(Date.parse(row.starts_at)) &&
    Number.isInteger(row.minutes) && Number.isInteger(row.price_cents) && Number.isInteger(row.capacity) &&
    Array.isArray(row.bookings) && row.bookings.every(person => person &&
      [person.id, person.first_name, person.last_name, person.email, person.phone].every(value => typeof value === 'string') &&
      (person.payment === undefined || (isPayment(person.payment) && typeof person.paid === 'boolean')) &&
      (person.reference === undefined || /^SC-[A-F0-9]{8}$/.test(person.reference)) &&
      (person.guardian === null || typeof person.guardian === 'string')))
}

export async function readAdminWorkshops(client?: AdminClient): Promise<AdminWorkshop[] | null> {
  const admin = client ?? await workshopAdmin()
  const [rows, proofs] = await Promise.all([
    workshopRpc(admin, 'studio_admin_workshops'),
    workshopRpc(admin, 'studio_admin_proofs'),
  ])
  if (Array.isArray(rows) && rows.every(isWorkshop)) {
    // Aucune image dans le planning. Une erreur de lecture laisse les séances accessibles.
    if (!Array.isArray(proofs)) return rows
    const received = new Set(proofs)
    return rows.map((row: AdminWorkshop) => ({
      ...row,
      bookings: row.bookings.map(person => ({
        ...person, hasProof: person.payment === 'virement' && !person.paid && received.has(person.id),
      })),
    }))
  }
  console.error('[admin-workshops.ts > readAdminWorkshops] Planning illisible, résultat reçu', Array.isArray(rows) ? rows.length : typeof rows)
  return null
}

export function workshopDates() {
  // La date de départ se lit en Belgique, même si le serveur est encore à la veille.
  const minimum = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Brussels' }).format(new Date())
  return seriesDates(minimum)
}
