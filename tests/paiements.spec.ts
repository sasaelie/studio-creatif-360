import { expect, test, type Locator, type Page } from '@playwright/test'
import { brusselsDate } from '../lib/calendar-dates'

function button(scope: Locator | Page, name: string) {
  return scope.getByRole('button', { name, exact: true })
}

async function noTicket(scope: Page | Locator) {
  await expect(scope.getByRole('img', { name: /QR code/ })).toHaveCount(0)
  await expect(scope.getByRole('link', { name: 'Ouvrir ma réservation' })).toHaveCount(0)
}

async function checkWidth(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1)
}

// Le premier mercredi de la démonstration a une seule place et un seul horaire.
async function checkout(page: Page, method: 'PayPal' | 'Virement bancaire') {
  await page.goto('/reservation')
  const demo = page.locator('[data-demo]')
  const day = demo.locator('[data-date]').nth(2)
  await expect(day).toHaveAccessibleName(/Dernière place/)
  await day.click()
  await demo.locator('[name=last]').fill('Dupré')
  await demo.getByRole('radio', { name: method, exact: true }).check()
  await demo.locator('[name=privacy]').check()
  const id = await demo.locator('[name=request]').inputValue()
  const reference = 'SC-' + id.slice(0, 8).toUpperCase()
  await button(demo, 'Passer au paiement').click()
  const payment = demo.locator('[data-checkout]')
  await expect(payment).toHaveAttribute('data-stage', 'checkout')
  await expect(payment).toContainText(reference)
  await expect(payment).toContainText(/30\s*€/)
  if (method === 'Virement bancaire') await transferInstructions(payment)
  await expect(day).toBeDisabled()
  await expect(day).toHaveAccessibleName(/Complet/)
  await noTicket(demo)
  await checkWidth(page)
  const registration = demo.locator('[data-registration="' + id + '"]')
  const inbox = demo.locator('[data-inbox]')
  return { demo, day, payment, registration, inbox, reference }
}

async function reservations(demo: Locator) {
  await button(demo, 'Organisateur').click()
  await button(demo, 'Réservations').click()
}

async function directTransfer(page: Page) {
  // Même un dimanche, la séance du mercredi suivant reste à venir après 73 heures.
  await page.clock.install({ time: new Date(brusselsDate(new Date()) + 'T00:00:00Z') })
  await page.goto('/reservation?vue=paiement')
  const demo = page.locator('[data-demo]')
  const payment = demo.locator('[data-checkout]')
  await transferInstructions(payment)
  const reference = await payment.getByText(/^SC-[A-F0-9]{8}$/).innerText()
  const date = brusselsDate((await payment.locator('time').getAttribute('datetime'))!)
  const day = demo.locator('[data-date="' + date + '"]')
  await expect(day).toHaveAccessibleName(/Complet/)
  await expect(day).toBeDisabled()
  await noTicket(demo)
  return { demo, payment, day, reference }
}

async function doubleClick(control: Locator) {
  // Deux commandes synchrones avant le prochain rendu, même si le bouton disparaît.
  await control.evaluate((button: HTMLButtonElement) => {
    button.click()
    button.click()
  })
}

type ProofStage = 'checkout' | 'requested'

async function unsent(payment: Locator, stage: ProofStage) {
  await expect(payment).toHaveAttribute('data-stage', stage)
  await expect(payment.locator('input[type=file]')).toHaveCount(1)
  await expect(payment).not.toContainText(/Justificatif transmis|en attente de confirmation par l’organisateur/)
  await expect(button(payment, 'Voir la demande côté organisateur')).toHaveCount(0)
  await expect(button(payment, 'Joindre ma preuve de paiement')).toHaveCount(0)
}

async function transferInstructions(payment: Locator) {
  await unsent(payment, 'checkout')
  await expect(payment).toHaveAttribute('data-method', 'virement')
  await expect(payment.getByRole('timer')).toBeVisible()
  await expect(payment).toContainText('StudioCreatif360 ASBL')
  await expect(payment).toContainText('BE00 0000 0000 0000')
  await expect(payment).toContainText(/30\s*€/)
  await expect(payment).toContainText('Communication')
  await expect(button(payment, 'Copier l’IBAN')).toBeVisible()
  await expect(button(payment, 'Copier la communication')).toBeVisible()
  await expect(payment.getByRole('button', { name: /Simuler un virement|Simuler un échec/ })).toHaveCount(0)
  await expect(button(payment, 'Envoyer le justificatif')).toBeDisabled()
}

async function exampleProof(payment: Locator) {
  const buffer = await payment.locator('header').screenshot({ animations: 'disabled' })
  return { name: 'exemple.png', mimeType: 'image/png', buffer }
}

async function chooseProof(payment: Locator, stage: ProofStage, image: Awaited<ReturnType<typeof exampleProof>>) {
  await payment.locator('input[type=file]').setInputFiles(image)
  await expect(button(payment, 'Envoyer le justificatif')).toBeEnabled()
  await expect(button(payment, 'Retirer le fichier')).toBeVisible()
  await expect(payment.getByRole('alert')).toHaveCount(0)
  await unsent(payment, stage)
}

async function sendProof(payment: Locator, stage: ProofStage) {
  const send = button(payment, 'Envoyer le justificatif')
  await expect(send).toBeDisabled()
  await chooseProof(payment, stage, await exampleProof(payment))
  await doubleClick(send)
  await expect(payment).toHaveAttribute('data-stage', 'proof')
  await expect(payment.getByText('Justificatif transmis', { exact: true })).toHaveCount(1)
  await expect(payment).toContainText('Votre réservation est en attente de confirmation par l’organisateur.')
  await expect(payment.getByRole('timer')).toHaveCount(0)
  await expect(button(payment, 'Voir la demande côté organisateur')).toBeVisible()
  await expect(send).toHaveCount(0)
}

async function noTransferRecord(demo: Locator, reference: string) {
  await button(demo, 'Organisateur').click()
  await expect(demo.locator('[data-demo-session]')).toHaveCount(1)
  await expect(demo.locator('[data-registration]').filter({ hasText: reference })).toHaveCount(0)
  await button(demo, 'Réservations').click()
  await demo.locator('[type=search]').fill(reference)
  await expect(demo.locator('[data-registration]')).toHaveCount(0)
  await button(demo, 'Virements à vérifier').click()
  await expect(demo.locator('[data-registration]')).toHaveCount(0)
  await button(demo, 'Historique').click()
  await expect(demo.locator('[data-history-item]').filter({ hasText: reference })).toHaveCount(0)
}

if (process.env.STUDIO_DEMO === '1') {
  test.beforeEach(async ({ context, baseURL }) => {
    const origin = new URL(baseURL!).origin
    await context.route('**/*', async route => {
      const request = route.request()
      const url = new URL(request.url())
      const external = url.protocol.startsWith('http') && url.origin !== origin
      if (external || !['HEAD', 'GET'].includes(request.method())) {
        await route.abort()
        throw new Error('Envoi inattendu pendant la simulation vers ' + url.hostname)
      }
      await route.continue()
    })
  })

  test('lien direct sans paiement, la dernière place se libère automatiquement après le délai', async ({ page }) => {
    const { demo, payment, day, reference } = await directTransfer(page)
    await page.clock.fastForward(14 * 60_000)
    await expect(payment).toHaveAttribute('data-stage', 'checkout')
    await expect(day).toBeDisabled()
    await page.clock.fastForward(2 * 60_000)
    await expect(payment).toHaveCount(0)
    await expect(demo).toContainText('Le délai de paiement est écoulé. La place a été libérée.')
    await expect(day).toHaveAccessibleName(/Dernière place/)
    await expect(day).toBeEnabled()
    await noTicket(demo)
    await noTransferRecord(demo, reference)
  })

  test('un virement sans justificatif envoyé reste invisible à l’organisateur et expire après 15 minutes', async ({ page }) => {
    const { demo, payment, day, reference } = await directTransfer(page)
    await page.clock.fastForward(14 * 60_000)
    await chooseProof(payment, 'checkout', await exampleProof(payment))
    await expect(day).toBeDisabled()
    await noTicket(demo)
    await noTransferRecord(demo, reference)
    await button(demo, 'Participants').click()
    await unsent(payment, 'checkout')
    await page.clock.fastForward(2 * 60_000)
    await expect(payment).toHaveCount(0)
    await expect(day).toHaveAccessibleName(/Dernière place/)
    await expect(day).toBeEnabled()
    await noTicket(demo)
    await noTransferRecord(demo, reference)
  })

  test('après envoi du justificatif, la place reste retenue au-delà de 72 heures jusqu’au contrôle du paiement', async ({ page }) => {
    const { demo, payment, day, reference } = await directTransfer(page)
    await sendProof(payment, 'checkout')
    await page.clock.fastForward(16 * 60_000)
    await expect(payment).toHaveAttribute('data-stage', 'proof')
    await expect(day).toBeDisabled()
    await noTicket(demo)
    await page.clock.fastForward(73 * 3_600_000)
    await expect(payment).toHaveAttribute('data-stage', 'proof')
    await expect(payment).toContainText('Votre réservation est en attente de confirmation par l’organisateur.')
    await expect(payment).toContainText(reference)
    await expect(day).toBeDisabled()
    await noTicket(demo)
    await button(payment, 'Voir la demande côté organisateur').click()
    const person = demo.locator('[data-registration]').filter({ hasText: reference })
    await expect(person).toBeVisible()
    await expect(person).toContainText('Virement bancaire · À vérifier')
    await expect(person).toContainText('Justificatif reçu')
    await expect(button(person, 'Envoyer la réservation')).toHaveCount(0)
    await person.getByText('Confirmer le virement').click()
    await person.getByRole('checkbox', { name: /vérifié/ }).check()
    await button(person, 'Confirmer le paiement').click()
    await expect(person).toContainText('Virement bancaire · Payé')
    const result = demo.getByRole('status').filter({ hasText: 'Règlement confirmé' })
    await expect(result).toContainText(reference)
    await expect(result).toBeInViewport()
    await button(demo, 'Participants').click()
    const inbox = demo.locator('[data-inbox]')
    await expect(inbox).toContainText(reference)
    await expect(inbox).toContainText('Réservation confirmée')
    await expect(inbox.getByRole('link', { name: 'Ouvrir ma réservation' })).toHaveCount(1)
    await expect(day).toBeDisabled()
  })

  test('PayPal en attente, confirmation unique, annulation et remboursement à examiner', async ({ page }) => {
    const { day, payment, registration, inbox, demo, reference } = await checkout(page, 'PayPal')
    await button(payment, 'Simuler un paiement en attente').click()
    await expect(payment).toHaveAttribute('data-stage', 'paypal_pending')
    await noTicket(demo)
    await reservations(demo)
    await button(demo, 'En attente').click()
    await demo.locator('[type=search]').fill(reference)
    await expect(registration).toContainText('Camille Dupré')
    await expect(registration.getByText('Enregistrer le règlement')).toHaveCount(0)
    await expect(button(registration, 'Envoyer la réservation')).toHaveCount(0)
    await button(demo, 'Participants').click()
    await expect(payment).toHaveAttribute('data-stage', 'paypal_pending')
    await noTicket(demo)
    await doubleClick(button(payment, 'Simuler un paiement confirmé'))
    const link = demo.getByRole('link', { name: 'Ouvrir ma réservation' })
    await expect(link).toHaveCount(1)
    await expect(day).toBeDisabled()
    const [ticket] = await Promise.all([page.context().waitForEvent('page'), link.click()])
    await expect(ticket.locator('main')).toContainText(reference)
    await expect(ticket.locator('main')).toContainText('Règlement reçu')
    await expect(ticket.getByRole('img', { name: /QR code/ })).toHaveCount(1)
    await button(inbox, 'Annuler ma réservation').click()
    await expect(day).toBeDisabled()
    await doubleClick(button(inbox, 'Confirmer l’annulation'))
    await expect(day).toHaveAccessibleName(/Dernière place/)
    await noTicket(demo)
    await expect(ticket.locator('main')).toContainText(/Réservation annulée|Réservation introuvable/)
    await noTicket(ticket)
    await ticket.close()
    await reservations(demo)
    await button(demo, 'Historique').click()
    const cancelled = demo.locator('[data-history-item]').filter({ hasText: reference })
    await expect(cancelled).toHaveCount(1)
    await expect(cancelled.locator('[data-refund]')).toContainText('Remboursement à examiner')
    await checkWidth(page)
  })

  for (const action of ['Simuler un refus', 'Abandonner le paiement', 'Simuler l’expiration']) {
    test(action + ' libère une seule place et ne délivre aucun QR code', async ({ page }) => {
      const { demo, payment, day, registration } = await checkout(page, 'PayPal')
      await doubleClick(button(payment, action))
      await expect(day).toHaveAccessibleName(/Dernière place/)
      await expect(day).toBeEnabled()
      await expect(payment).toHaveCount(0)
      await noTicket(demo)
      await reservations(demo)
      await expect(registration).toHaveCount(0)
    })
  }

  test('passer du virement au règlement sur place conserve la demande et confirme la place', async ({ page }) => {
    const { payment, day, demo, registration, reference } = await checkout(page, 'Virement bancaire')
    await payment.getByText('Changer de moyen de paiement').click()
    await button(payment, 'Confirmer sur place').click()
    await expect(demo.getByRole('link', { name: 'Ouvrir ma réservation' })).toHaveCount(1)
    await expect(day).toBeDisabled()
    await reservations(demo)
    await button(demo, 'Confirmées').click()
    await demo.locator('[type=search]').fill(reference)
    await expect(registration).toContainText('Camille Dupré')
    await expect(registration).toContainText('À régler sur place')
  })

  test('retirer le justificatif ou choisir un fichier invalide bloque tout envoi', async ({ page }) => {
    const { payment, demo } = await checkout(page, 'Virement bancaire')
    const image = await exampleProof(payment)
    const send = button(payment, 'Envoyer le justificatif')
    await chooseProof(payment, 'checkout', image)
    await button(payment, 'Retirer le fichier').click()
    await expect(send).toBeDisabled()
    await unsent(payment, 'checkout')
    const invalid = [
      { ...image, name: 'document.pdf', mimeType: 'application/pdf' },
      { ...image, name: 'incohérent.jpg', mimeType: 'image/jpeg' },
      { ...image, name: 'vide.png', buffer: Buffer.alloc(0) },
      { ...image, name: 'trop-grand.png', buffer: Buffer.concat([image.buffer], 3 * 1024 * 1024 + 1) },
      { ...image, name: 'tronqué.png', buffer: image.buffer.subarray(0, 8) },
    ]
    for (const file of invalid) {
      await test.step(file.name, async () => {
        await chooseProof(payment, 'checkout', image)
        await payment.locator('input[type=file]').setInputFiles(file)
        await expect(payment.getByRole('alert')).toBeVisible()
        await expect(send).toBeDisabled()
        await unsent(payment, 'checkout')
        await noTicket(demo)
      })
    }
    await sendProof(payment, 'checkout')
    await noTicket(demo)
  })

  test('au retour de l’application bancaire, justificatif, remplacement et refus gardent la même référence', async ({ page }) => {
    const { payment, day, demo, registration, reference } = await checkout(page, 'Virement bancaire')
    // Intercepter la copie localement et représenter l’application bancaire par un onglet vide.
    const copies = await page.evaluateHandle(() => {
      const values: string[] = []
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText: async (value: string) => { values.push(value) } },
      })
      return values
    })
    await button(payment, 'Copier l’IBAN').click()
    await button(payment, 'Copier la communication').click()
    await expect.poll(() => copies.jsonValue()).toEqual([expect.stringMatching(/^BE00(?:\s?0000){3}$/), reference])
    const bank = await page.context().newPage()
    await bank.bringToFront()
    await page.bringToFront()
    await bank.close()
    await unsent(payment, 'checkout')
    await expect(payment).toContainText(reference)
    await noTicket(demo)
    await sendProof(payment, 'checkout')
    for (const channel of ['WhatsApp', 'e-mail']) {
      const contact = payment.locator('details').filter({ hasText: channel })
      await contact.locator('summary').click()
      await expect(contact.locator('blockquote')).toContainText(reference)
      await contact.locator('summary').click()
    }
    await expect(day).toBeDisabled()
    await noTicket(demo)
    await reservations(demo)
    await button(demo, 'Virements à vérifier').click()
    await demo.locator('[type=search]').fill(reference)
    await expect(registration).toContainText('Camille Dupré')
    await expect(registration).toContainText('Virement bancaire · À vérifier')
    await button(registration, 'Voir le justificatif').click()
    await expect(registration.locator('[data-proof="image"] img')).toBeVisible()
    await expect(registration).toContainText(reference)
    await checkWidth(page)
    const reason = 'La communication du virement est illisible.'
    await button(registration, 'Demander un autre justificatif').click()
    await registration.getByLabel('Motif pour le participant').fill(reason)
    await button(registration, 'Envoyer la demande').click()
    await button(demo, 'Participants').click()
    await unsent(payment, 'requested')
    await expect(button(payment, 'Envoyer le justificatif')).toBeDisabled()
    await expect(payment).toContainText(reason)
    await expect(day).toBeDisabled()
    await noTicket(demo)
    const file = payment.locator('input[type=file]')
    await file.setInputFiles({ name: 'illisible.png', mimeType: 'image/png', buffer: Buffer.from('image illisible') })
    await expect(payment.getByRole('alert')).toBeVisible()
    await unsent(payment, 'requested')
    await sendProof(payment, 'requested')
    await button(payment, 'Voir la demande côté organisateur').click()
    await button(registration, 'Voir le justificatif').click()
    const preview = registration.locator('[data-proof="image"] img')
    await expect(preview).toBeVisible()
    await expect(preview).toHaveAttribute('src', /^blob:/)
    await expect.poll(() => preview.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0)
    const refusal = 'Le montant reçu ne correspond pas au tarif de cet atelier.'
    await button(registration, 'Refuser la demande').click()
    await registration.getByLabel('Motif pour le participant').fill(refusal)
    await button(registration, 'Confirmer le refus').click()
    await button(demo, 'Participants').click()
    await expect(day).toHaveAccessibleName(/Dernière place/)
    await expect(demo).toContainText(refusal)
    await noTicket(demo)
  })
}
