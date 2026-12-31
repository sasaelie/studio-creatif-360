import 'server-only'
import { redirect } from 'next/navigation'
import { getAdminToken } from './admin-session'
import { studioScope } from './studio-scope'
import { studioClient } from './studio-supabase'
import { isPayment, type Payment } from './workshop-types'
import { seriesDates } from './series'

interface Participant {
  id: string
  first_name: string
  last_name: string
  email: string
  phone: string
  guardian: string | null
  payment?: Payment
  paid?: boolean
  reference?: string
}

export interface AdminWorkshop {
  id: string
  title: string
  audience: 'enfants' | 'adultes'
  starts_at: string
  minutes: number
  capacity: number
  price_cents: number
  closed: boolean
  bookings: Participant[]
}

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
type WorkshopRpc = 'studio_admin_workshops' | 'studio_create_workshop' | 'studio_create_series' | 'studio_manage_workshop' | 'studio_mark_paid'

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
  return Boolean(row && typeof row.id === 'string' && typeof row.title === 'string' &&
    (row.audience === 'enfants' || row.audience === 'adultes') && typeof row.closed === 'boolean' &&
    typeof row.starts_at === 'string' && Number.isFinite(Date.parse(row.starts_at)) &&
    Number.isInteger(row.minutes) && Number.isInteger(row.price_cents) && Number.isInteger(row.capacity) &&
    Array.isArray(row.bookings) && row.bookings.every(person => person &&
      [person.id, person.first_name, person.last_name, person.email, person.phone].every(value => typeof value === 'string') &&
      (person.payment === undefined || (isPayment(person.payment) && typeof person.paid === 'boolean')) &&
      (person.reference === undefined || /^SC-[A-F0-9]{8}$/.test(person.reference)) &&
      (person.guardian === null || typeof person.guardian === 'string')))
}

export async function readAdminWorkshops(): Promise<AdminWorkshop[] | null> {
  const rows = await workshopRpc(await workshopAdmin(), 'studio_admin_workshops')
  if (Array.isArray(rows) && rows.every(isWorkshop)) return rows
  console.error('[admin-workshops.ts > readAdminWorkshops] Planning illisible, résultat reçu', Array.isArray(rows) ? rows.length : typeof rows)
  return null
}

export function workshopDates() {
  // La date de départ se lit en Belgique, même si le serveur est encore à la veille.
  const minimum = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Brussels' }).format(new Date())
  return seriesDates(minimum)
}
