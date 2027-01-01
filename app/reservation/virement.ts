'use server'

import { participantBank } from '@/lib/bank-store'
import { validRequest } from '@/lib/ticket'
import { isWorkshopId } from '@/lib/workshops'

export async function bankForWorkshop(workshop: string) {
  if (typeof workshop !== 'string' || !isWorkshopId(workshop)) return null
  return participantBank(workshop, null)
}

export async function bankForTicket(request: string) {
  if (!validRequest(request)) return null
  return participantBank(null, request)
}
