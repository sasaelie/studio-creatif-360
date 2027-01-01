import 'server-only'
import { createHash } from 'node:crypto'
import { readAdminWorkshops, workshopRpc, type workshopAdmin } from './admin-workshops'
import { bookingEmail, type BookingMailKind } from './booking-email'
import { notificationAddress } from './contact-store'
import { validEmail } from './registration-input'
import { studioScope } from './studio-scope'
import { studioClient } from './studio-supabase'
import { validRequest, validTicket, type Ticket } from './ticket'

type Delivery = 'accepted' | 'manual' | 'skipped'
type AdminClient = Awaited<ReturnType<typeof workshopAdmin>>

function live() {
  return studioScope() === 'production' && process.env.STUDIO_E2E !== '1' && process.env.STUDIO_DEMO !== '1'
}

async function send(kind: BookingMailKind, request: string, ticket: Ticket,
  recipient: string, contact: string | null): Promise<Delivery> {
  const key = process.env.RESEND_API_KEY
  if (!key || !validEmail(recipient)) return 'manual'
  // La référence privée du billet ne doit apparaître ni dans les journaux ni dans les en-têtes.
  const event = createHash('sha256').update(request.toLowerCase()).digest('hex')
  const body = JSON.stringify({
    from: 'StudioCreatif360 <reservations@studiocreatif360.be>',
    to: [recipient], reply_to: contact && validEmail(contact) ? contact : undefined,
    ...bookingEmail(kind, ticket, request),
  })
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST', cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(3500),
        headers: {
          Authorization: 'Bearer ' + key, 'Content-Type': 'application/json',
          'Idempotency-Key': 'studio/' + kind + '/' + event,
        },
        body,
      })
      if (response.ok) {
        const result = await response.json()
        if (typeof result?.id === 'string' && result.id) return 'accepted'
      }
      if (attempt || (response.status < 500 && response.status !== 429)) {
        console.warn('[booking-notifications.ts > send] Envoi non confirmé, type et statut', kind, response.status)
        return 'manual'
      }
    } catch {
      if (attempt) console.warn('[booking-notifications.ts > send] Service indisponible, type', kind)
    }
    if (!attempt) await new Promise(resolve => setTimeout(resolve, 1100))
  }
  return 'manual'
}

// L’envoi est indépendant de la transaction déjà validée. Un incident d’envoi
// ne doit jamais provoquer une nouvelle inscription ou un nouveau paiement.
export async function notifyBooking(request: string, email: string): Promise<Delivery> {
  if (!live()) return 'skipped'
  try {
    if (!validRequest(request) || !validEmail(email)) return 'manual'
    const [{ data, error }, contact] = await Promise.all([
      studioClient().rpc('studio_ticket', { p_scope: studioScope(), p_request: request }),
      notificationAddress(),
    ])
    if (error || !validTicket(data)) return 'manual'
    const pending = data.price_cents > 0 && data.payment !== 'sur_place' && !data.paid
    // Deux destinataires séparés. Seul le participant reçoit le lien sans compte.
    const [result, notice] = await Promise.all([
      send(pending ? 'pending' : 'confirmed', request, data, email, contact),
      contact ? send('organiser', request, data, contact, contact) : 'manual',
    ])
    if (notice !== 'accepted') console.warn('[booking-notifications.ts > notifyBooking] Avis à l’équipe non confirmé')
    return result
  } catch {
    console.warn('[booking-notifications.ts > notifyBooking] Envoi indisponible après inscription')
    return 'manual'
  }
}

export async function notifyPayment(client: AdminClient, id: string, booking: string): Promise<Delivery> {
  if (!live()) return 'skipped'
  try {
    // Relire le destinataire et le lien depuis les données privées de la même
    // inscription. Le formulaire de l’organisateur ne fournit aucune adresse.
    const [rows, request, contact] = await Promise.all([
      readAdminWorkshops(client),
      workshopRpc(client, 'studio_admin_ticket', { p_id: id, p_booking: booking }),
      notificationAddress(),
    ])
    const slot = rows?.find(row => row.id === id)
    const person = slot?.bookings.find(row => row.id === booking)
    if (!slot || !person?.paid || !person.payment || typeof request !== 'string' || !validRequest(request)) return 'manual'
    if (person.payment === 'sur_place' || slot.price_cents === 0) return 'skipped'
    const { title, audience, starts_at, price_cents, minutes } = slot
    const ticket = { title, audience, starts_at, price_cents, minutes, paid: true, payment: person.payment }
    return await send('confirmed', request, ticket, person.email, contact)
  } catch {
    console.warn('[booking-notifications.ts > notifyPayment] Envoi indisponible après règlement')
    return 'manual'
  }
}
