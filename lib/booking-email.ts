import { site } from '../data/site'
import { reference, validRequest, validTicket, type Ticket } from './ticket'
import { formatSession, paymentLabels } from './workshop-types'

export type BookingMailKind = 'pending' | 'confirmed' | 'organiser'

function escapeHtml(value: string) {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;')
}

function message(kind: BookingMailKind, ticket: Ticket) {
  const pending = ticket.price_cents > 0 && ticket.payment !== 'sur_place' && !ticket.paid
  if (kind === 'organiser') {
    return {
      heading: 'Nouvelle inscription à l’atelier',
      intro: pending
        ? 'Une place est retenue. Vérifiez la réception du règlement avant de confirmer la réservation dans le planning.'
        : 'Une place est réservée. Retrouvez les coordonnées de la personne inscrite dans le planning.',
      action: 'Ouvrir le planning',
    }
  }
  if (kind === 'pending' || pending) {
    return {
      heading: 'Votre demande est en attente de confirmation',
      intro: 'Nous gardons votre place le temps de vérifier le règlement. Si vous avez déjà payé, ne payez pas une seconde fois. Vous recevrez votre confirmation dès que l’atelier aura validé le règlement.',
      action: 'Suivre ma demande',
    }
  }
  return {
    heading: 'Votre réservation est confirmée',
    intro: 'Votre place est réservée. Retrouvez votre QR code en ouvrant votre réservation. À bientôt à l’atelier !',
    action: 'Ouvrir ma réservation',
  }
}

export function bookingEmail(kind: BookingMailKind, ticket: Ticket, requestId: string): {
  subject: string; text: string; html: string
} {
  if (!validRequest(requestId) || !validTicket(ticket)) throw new Error('Données de réservation invalides.')
  const { heading, intro, action } = message(kind, ticket)
  const { day, start, end, price } = formatSession(ticket)
  const organiser = kind === 'organiser'
  const url = site.origin + (organiser ? '/admin/seances' : '/reservation/billet#' + requestId)
  const note = organiser ? 'Accès réservé à l’équipe du Studio.' : 'Gardez ce lien personnel pour vous. Il permet de consulter votre réservation sans compte.'
  const details = [
    ticket.title.replace(/[\x00-\x1f\x7f-\x9f\u2028\u2029]/g, ' ').trim() + ' · ' + ticket.audience,
    `${day} de ${start} à ${end}`,
    ...(organiser ? [] : [site.address.join(', ')]),
    ticket.price_cents === 0 ? 'Atelier gratuit' : [price, paymentLabels[ticket.payment], ticket.paid ? 'Règlement validé' : ''].filter(Boolean).join(' · '),
    'Référence ' + reference(requestId),
  ]
  const subject = heading + ' · ' + site.name
  const text = [heading, intro, details.join('\n'), action + '\n' + url, note, site.legalName].join('\n\n')
  const html = `<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escapeHtml(subject)}</title></head>
<body style="margin:0;background:#f7f7f7;color:#292638;font:16px/1.6 Arial,sans-serif">
  <div style="max-width:540px;margin:16px auto;padding:24px;background:#fff;border-top:5px solid #edc9d4">
    <p style="margin:0;color:#710920;font-weight:bold">${escapeHtml(site.legalName)}</p>
    <h1 style="font:normal 28px/1.2 Georgia,serif">${escapeHtml(heading)}</h1>
    <p>${escapeHtml(intro)}</p>
    <p style="background:#fcf4f6;padding:16px;border-radius:12px;overflow-wrap:anywhere">${details.map(escapeHtml).join('<br>')}</p>
    <p style="margin:24px 0"><a style="display:inline-block;background:#204f43;color:#fff;text-decoration:none;font-weight:bold;padding:12px 20px;border-radius:26px" href="${escapeHtml(url)}">${escapeHtml(action)}</a></p>
    <p style="font-size:14px;color:#565364;margin-bottom:0">${escapeHtml(note)}</p>
  </div>
</body></html>`
  return { subject, text, html }
}
