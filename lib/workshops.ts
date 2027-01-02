import 'server-only'
import { validCourseDetails } from './course-details'
import { studioClient, studioConfigured } from './studio-supabase'
import { studioScope } from './studio-scope'
import { isPayment, type Workshop } from './workshop-types'

export const isWorkshopId = (id: string) => /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(id)

function isWorkshop(row: Partial<Workshop> | null): row is Workshop {
  if (!row || !validCourseDetails(row) || typeof row.id !== 'string' || !isWorkshopId(row.id) || typeof row.title !== 'string' || !row.title.trim()) return false
  if (row.audience !== 'enfants' && row.audience !== 'adultes') return false
  if (row.payments !== undefined && (!Array.isArray(row.payments) || !row.payments.length || !row.payments.every(isPayment))) return false
  const { minutes, capacity, price_cents: price, remaining } = row
  return typeof row.starts_at === 'string' && Number.isFinite(Date.parse(row.starts_at))
    && typeof minutes === 'number' && Number.isInteger(minutes) && minutes > 0
    && typeof capacity === 'number' && Number.isInteger(capacity) && capacity > 0
    && typeof price === 'number' && Number.isInteger(price) && price >= 0
    && typeof remaining === 'number' && Number.isInteger(remaining) && remaining >= 0 && remaining <= capacity
}

export async function listWorkshops(): Promise<Workshop[] | null> {
  if (!studioConfigured()) {
    console.warn('[workshops.ts > listWorkshops] Configuration Supabase reçue', 'absente')
    return null
  }
  try {
    const { data, error } = await studioClient().rpc('studio_workshops', { p_scope: studioScope() })
    if (error || !Array.isArray(data) || !data.every(isWorkshop)) {
      console.error('[workshops.ts > listWorkshops] Liste illisible, code reçu', error?.code ?? 'format inattendu')
      return null
    }
    return data
  } catch (error) {
    console.error('[workshops.ts > listWorkshops] Lecture indisponible, erreur reçue', error instanceof Error ? error.name : typeof error)
    return null
  }
}
