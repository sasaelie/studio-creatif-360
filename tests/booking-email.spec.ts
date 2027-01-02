import { expect, test } from '@playwright/test'
import { bookingEmail } from '../lib/booking-email'
import type { Ticket } from '../lib/ticket'

const requestId = 'c0ffeeba-5276-404b-b0c8-770b06dca96c'
const privateUrl = 'https://www.studiocreatif360.be/reservation/billet#' + requestId
const ticket: Ticket = {
  title: 'Coudre une pochette', audience: 'adultes', starts_at: '2027-07-14T13:15:00Z',
  minutes: 120, price_cents: 3000, payment: 'virement', paid: false,
}

test('un paiement en attente donne le lien de suivi sans annoncer de confirmation', () => {
  for (const payment of ['virement', 'paypal'] as const) {
    // Un appel prématuré au modèle de confirmation ne doit pas valider le paiement.
    for (const kind of ['pending', 'confirmed'] as const) {
      const mail = bookingEmail(kind, { ...ticket, payment }, requestId)
      expect(mail.subject).toMatch(/en attente/i)
      expect(mail.text).toContain(privateUrl)
      expect(mail.html).toContain(`href="${privateUrl}"`)
      for (const body of [mail.text, mail.html]) {
        expect(body).toMatch(/en attente/i)
        expect(body).toMatch(payment === 'virement' ? /virement/i : /paypal/i)
        expect(body).not.toMatch(/réservation (?:est )?confirmée|(?:règlement|paiement) (?:validé|reçu)|QR code/i)
      }
    }
  }
})

test('la confirmation donne accès au QR et distingue sur place, paiement reçu et gratuité', () => {
  for (const [changes, detail] of [
    [{ payment: 'sur_place' }, /sur place/i],
    [{ paid: true }, /règlement (?:validé|reçu)/i],
    [{ price_cents: 0 }, /gratuit/i],
  ] as const) {
    const mail = bookingEmail('confirmed', { ...ticket, ...changes }, requestId)
    expect(mail.subject).toMatch(/confirmée/i)
    expect(mail.subject).not.toContain(requestId)
    expect(mail.text).toContain(privateUrl)
    expect(mail.html).toContain(`href="${privateUrl}"`)
    for (const body of [mail.text, mail.html]) {
      expect(body).toMatch(detail)
      expect(body).toMatch(/QR code/i)
      expect(body).toContain('SC-C0FFEEBA')
      expect(body).toContain('4101 Seraing')
      // Heure de Belgique en été, quelle que soit la zone du serveur.
      expect(body).toMatch(/15:15.*17:15/)
    }
  }
})

test('l’équipe rejoint le planning sans recevoir le lien privé du participant', () => {
  const mail = bookingEmail('organiser', { ...ticket, starts_at: '2027-01-14T13:15:00Z' }, requestId)
  expect(mail.subject).not.toContain(requestId)
  for (const body of [mail.text, mail.html]) {
    expect(body).toContain('https://www.studiocreatif360.be/admin/seances')
    expect(body).toContain('SC-C0FFEEBA')
    expect(body).toMatch(/14:15.*16:15/)
    expect(body).not.toContain('/reservation/billet')
    expect(body).not.toContain(requestId)
  }
})

test('le titre de l’atelier reste du texte et le lien exige une référence valide', () => {
  const title = 'Coton & lin <été> "bleu"'
  const mail = bookingEmail('pending', { ...ticket, title }, requestId)
  expect(mail.text).toContain(title)
  expect(mail.html).toContain('Coton &amp; lin &lt;été&gt;')
  expect(mail.html).not.toContain('<été>')
  expect(() => bookingEmail('pending', ticket, 'identifiant invalide')).toThrow()
})
