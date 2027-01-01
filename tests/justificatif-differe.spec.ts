import { expect, test, type APIRequestContext, type Page } from '@playwright/test'
import { createHash } from 'node:crypto'

const api = 'http://127.0.0.1:37391'
const site = 'http://127.0.0.1:3120'
const publishable = 'studio-local-publishable'
const ibanStudio = 'BE68539007547034'
const ibanFictif = 'BE00 0000 0000 0000'
const email = 'preuve-differee@example.test'

async function limiterAuSite(page: Page) {
  await page.route('**/*', route => new URL(route.request().url()).origin === site ? route.continue() : route.abort())
  await page.routeWebSocket(() => true, socket => socket.close())
}

// Les contrôles de suppression interrogent le simulateur indépendamment de l’état de l’interface.
async function rpcLocale(request: APIRequestContext, fonction: string, params = {}, admin = false) {
  return request.post(api + '/rest/v1/rpc/' + fonction, {
    headers: { apikey: publishable, ...(admin && { authorization: 'Bearer local-studio-session' }) },
    data: { p_scope: 'preview', ...params }, maxRedirects: 0,
  })
}

async function ouvrirPlanning(page: Page) {
  await page.goto('/admin')
  await page.getByLabel('Adresse e-mail de connexion', { exact: true }).fill('admin@example.test')
  await page.getByLabel('Mot de passe administrateur').fill('atelier-local-essai')
  await page.getByRole('button', { name: 'Se connecter' }).click()
  await page.getByRole('link', { name: 'Gérer les séances' }).click()
}

async function publierEtDeconnecter(page: Page, date: string) {
  await ouvrirPlanning(page)
  await page.getByRole('button', { name: 'Créer un atelier' }).click()
  const form = page.locator('#nouvelle')
  await form.getByRole('button', { name: 'Adultes' }).click()
  await form.locator('[name=date]').fill(date)
  await form.locator('[name=time]').fill('15:00')
  await form.locator('[name=end]').fill('17:00')
  await form.getByRole('checkbox', { name: 'Virement bancaire' }).check()
  await form.getByRole('checkbox', { name: 'Sur place' }).uncheck()
  await form.getByRole('button', { name: 'Publier la séance' }).click()
  await expect(page).toHaveURL(/status=created/)
  await page.getByRole('button', { name: 'Se déconnecter' }).click()
  await expect(page).toHaveURL(/status=signed-out/)
}

async function captureFictive(page: Page) {
  const png = await page.evaluate(iban => {
    const canvas = document.createElement('canvas')
    canvas.width = 720
    canvas.height = 480
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#008040'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.fillStyle = '#ff0000'
    ctx.fillRect(0, 232, canvas.width, 16)
    ctx.fillStyle = '#ffffff'
    ctx.fillText(iban, 32, 244)
    return canvas.toDataURL('image/png').split(',')[1]
  }, ibanFictif)
  return { name: 'releve-' + ibanFictif.replaceAll(' ', '') + '.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') }
}

async function demanderVirement(page: Page, date: string) {
  await page.goto('/reservation')
  await page.locator('[data-date="' + date + '"]').tap()
  await page.locator('[name=first]').fill('Lucie')
  await page.locator('[name=last]').fill('Exemple')
  await page.locator('[name=email]').fill(email)
  await page.locator('[name=privacy]').check()
  const identifiant = await page.locator('[name=request]').inputValue()
  await page.getByRole('button', { name: 'Passer au paiement' }).tap()
  await expect(page.getByRole('link', { name: 'Suivre ma réservation' })).toBeVisible()
  return identifiant
}

async function deposer(page: Page, date: string) {
  const identifiant = await demanderVirement(page, date)
  await page.getByRole('link', { name: 'Suivre ma réservation' }).tap()
  await expect(page).toHaveURL(site + '/reservation/billet#' + identifiant)
  const joindre = page.getByRole('button', { name: 'Joindre un justificatif' })
  await joindre.tap()
  const fichier = await captureFictive(page)
  const choisir = page.getByLabel('Choisir ma capture')
  await choisir.setInputFiles({ ...fichier, buffer: Buffer.from('pas une image') })
  await expect(page.getByText('Choisissez une image JPEG ou PNG lisible.')).toBeVisible()
  await choisir.setInputFiles({ ...fichier, buffer: Buffer.alloc(3 * 1024 * 1024 + 1) })
  await expect(page.getByText('Choisissez une image JPEG ou PNG de 3 Mo maximum.')).toBeVisible()
  await choisir.setInputFiles(fichier)
  const masque = page.locator('canvas[aria-label="Masquer une ligne"]')
  await masque.tap()
  const envoyer = page.getByRole('button', { name: 'Envoyer le justificatif' })
  await expect(envoyer).toBeDisabled()
  await page.getByRole('checkbox', { name: /J’ai masqué mon IBAN/ }).check()
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1)
  await envoyer.tap()
  await expect(page.getByText('Justificatif envoyé')).toBeVisible()
  await expect(masque).toHaveCount(0)
  await page.reload()
  await expect(page.getByText('Justificatif envoyé')).toBeVisible()
  await expect(joindre).toHaveCount(0)
  await expect(page.getByRole('article', { name: 'Détails de la réservation' })).toContainText('En attente de confirmation')
  await expect(page.getByRole('img', { name: /QR code/ })).toHaveCount(0)
  return { identifiant, html: await page.content(), original: fichier.buffer.toString('base64') }
}

function verifierConfidentialite(html: string, original: string, chiffre: string) {
  expect(html.replace(/\s/g, '').includes(ibanFictif.replaceAll(' ', ''))).toBe(false)
  expect(html.includes(original) || html.includes(chiffre)).toBe(false)
  expect(/iVBORw0KGgo|\/9j\/4[A-Za-z0-9+/]{40}|p_ciphertext/.test(html)).toBe(false)
}

if (process.env.STUDIO_E2E === '1' && process.env.STUDIO_BANK_IBAN === ibanStudio &&
    /^[a-f0-9]{64}$/i.test(process.env.STUDIO_PROOF_KEY ?? '')) {
  test.beforeEach(async ({ request, baseURL }, info) => {
    test.skip(info.project.name !== 'mobile', 'La séance fictive est partagée entre les navigateurs.')
    test.setTimeout(100_000)
    if (baseURL !== site || process.env.STUDIO_SUPABASE_URL !== api ||
        process.env.STUDIO_SUPABASE_PUBLISHABLE_KEY !== publishable ||
        (process.env.STUDIO_ADMIN_EMAILS || process.env.STUDIO_ADMIN_EMAIL)?.split(',')[0].trim() !== 'admin@example.test' ||
        process.env.VERCEL_ENV === 'production') throw new Error('Dépôt réservé au simulateur local.')
    const reset = await request.post(api + '/reset', { headers: { 'x-studio-test': 'reservation' }, maxRedirects: 0 })
    expect(await reset.json()).toEqual({ fixture: 'studio-reservation' })
  })

  test('le suivi garde la capture en préparation et les deux vues se mettent à jour au retour de la banque', async ({
    page, browser, baseURL, viewport,
  }) => {
    const date = new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10)
    await limiterAuSite(page)
    await publierEtDeconnecter(page, date)
    const mobile = { baseURL, viewport, isMobile: true, hasTouch: true, reducedMotion: 'reduce' as const }
    const formulaire = await browser.newPage(mobile)
    const suivi = await browser.newPage(mobile)
    try {
      await limiterAuSite(formulaire)
      await limiterAuSite(suivi)
      const identifiant = await demanderVirement(formulaire, date)
      await suivi.goto('/reservation/billet#' + identifiant)
      await suivi.getByRole('button', { name: 'Joindre un justificatif' }).tap()
      await suivi.getByLabel('Choisir ma capture').setInputFiles(await captureFictive(suivi))
      const masque = suivi.locator('canvas[aria-label="Masquer une ligne"]')
      await masque.tap()
      const accord = suivi.getByRole('checkbox', { name: /J’ai masqué mon IBAN/ })
      await accord.check()
      await suivi.getByRole('button', { name: 'Vérifier mon règlement' }).tap()
      await expect(suivi.getByText('L’équipe n’a pas encore validé le règlement.')).toBeVisible()
      await expect(accord).toBeChecked()
      await expect(masque).toBeVisible()
      await expect(suivi.getByRole('button', { name: 'Annuler le dernier masque' })).toBeEnabled()

      // L’équipe constate le crédit sur son compte alors que le participant
      // n’a pas encore envoyé sa pièce. Les deux onglets restent ouverts.
      await ouvrirPlanning(page)
      await page.getByRole('button', { name: '1 règlement à vérifier', exact: true }).click()
      const personne = page.locator('[data-registration]').filter({ hasText: email })
      await personne.getByText('Confirmer le virement', { exact: true }).click()
      await personne.getByLabel('J’ai vérifié la réception du paiement.').check()
      await personne.getByRole('button', { name: 'Confirmer le paiement' }).click()
      await expect(page).toHaveURL(/status=paid/)
      for (const onglet of [formulaire, suivi]) {
        await onglet.bringToFront()
        await onglet.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
        const fiche = onglet.getByRole('article', { name: 'Détails de la réservation' })
        await expect(fiche).toContainText('Règlement validé')
        await expect(fiche.getByRole('img', { name: /QR code/ })).toBeVisible()
        await expect(fiche.getByRole('region', { name: 'Coordonnées de virement' })).toHaveCount(0)
        await expect(fiche.getByText('Envoyer le justificatif')).toHaveCount(0)
      }
      await expect(masque).toHaveCount(0)
    } finally {
      await formulaire.close()
      await suivi.close()
    }
  })

  for (const issue of ['validation du virement', 'retrait sans validation', 'retrait après la séance']) {
    test('justificatif différé, lecture privée et suppression après ' + issue, async ({
      page, browser, baseURL, viewport, request,
    }) => {
      const date = new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10)
      await limiterAuSite(page)
      await publierEtDeconnecter(page, date)
      const liste = () => rpcLocale(request, 'studio_admin_proofs', {}, true)
      expect((await liste()).status()).toBe(403)

      const mobile = { baseURL, viewport, isMobile: true, hasTouch: true, reducedMotion: 'reduce' as const }
      const visiteur = await browser.newPage(mobile)
      await limiterAuSite(visiteur)
      const { identifiant, html, original } = await deposer(visiteur, date).finally(() => visiteur.close())
      const statut = () => rpcLocale(request, 'studio_proof_status', { p_request: identifiant })
      expect(await (await statut()).json()).toBe('received')

      // Le téléphone du participant est fermé avant la nouvelle connexion de l’équipe.
      const passed = issue === 'retrait après la séance'
      if (passed) await page.clock.setFixedTime(new Date(date + 'T20:00:00Z'))
      await ouvrirPlanning(page)
      await page.getByRole('button', { name: '1 règlement à vérifier', exact: true }).click()
      const personne = page.locator('[data-registration]').filter({ hasText: email })
      await expect(personne).toContainText('Virement bancaire · À vérifier')
      await expect(personne.getByRole('button', { name: 'Envoyer la réservation' })).toHaveCount(0)
      const ids = {
        p_id: await page.locator('[data-workshop]').getAttribute('data-workshop'),
        p_booking: await personne.getAttribute('data-registration'),
      }
      const contenu = () => rpcLocale(request, 'studio_admin_proof', ids, true)
      expect((await rpcLocale(request, 'studio_admin_proof', ids)).status()).toBe(403)
      expect(await (await liste()).json()).toEqual([ids.p_booking])
      const [empreinte, chiffre] = (await (await contenu()).json()).split(':')
      expect(empreinte).toBe(createHash('sha256').update(identifiant.toLowerCase()).digest('hex'))
      expect(chiffre.length >= 64 && !chiffre.startsWith('/9j/')).toBe(true)
      verifierConfidentialite(html, original, chiffre)
      verifierConfidentialite(await page.content(), original, chiffre)
      const ouvrir = personne.getByRole('button', { name: 'Voir le justificatif' })
      const preuve = page.locator('canvas[aria-label="Justificatif de virement"]')
      await expect(preuve).toHaveCount(0)
      for (let lecture = 0; lecture < 2; lecture++) {
        await ouvrir.click()
        await expect(preuve).toBeVisible()
        // La zone verte a été transmise, la ligne rouge centrale est recouverte d’un masque opaque.
        await expect.poll(() => preuve.evaluate((canvas: HTMLCanvasElement) => {
          const ctx = canvas.getContext('2d')!
          const pixel = (y: number) => ctx.getImageData(canvas.width / 2, y, 1, 1).data
          const haut = pixel(canvas.height / 4)
          const centre = pixel(canvas.height / 2)
          return haut[1] > 90 && haut[0] < 50 &&
            centre[3] === 255 && centre[0] < 80 && centre[1] < 80 && centre[2] < 80
        })).toBe(true)
        await page.getByRole('button', { name: 'Fermer le justificatif' }).click()
        await expect(preuve).toHaveCount(0)
      }
      await expect(personne).toContainText('Virement bancaire · À vérifier')
      const valider = issue === 'validation du virement'
      if (valider) {
        await personne.getByText('Confirmer le virement', { exact: true }).click()
        await personne.getByLabel(/J’ai vérifié le virement ou la preuve/).check()
        await personne.getByRole('button', { name: 'Confirmer le paiement' }).click()
        await expect(page).toHaveURL(/status=paid/)
        await expect(personne).toContainText('Virement bancaire · Validé')
      } else {
        await personne.getByText(passed ? 'Retirer la demande sans valider le paiement' : 'Libérer la place', { exact: true }).click()
        await personne.getByLabel('Je confirme le retrait de cette inscription').check()
        await personne.getByRole('button', { name: 'Confirmer le retrait' }).click()
        await expect(page).toHaveURL(/status=released/)
        await expect(personne).toHaveCount(0)
      }
      await expect(ouvrir).toHaveCount(0)
      expect(await (await contenu()).json()).toBeNull()
      expect(await (await liste()).json()).toEqual([])
      expect(await (await statut()).json()).toBe('unavailable')

      const retour = await browser.newPage(mobile)
      try {
        await limiterAuSite(retour)
        await retour.goto('/reservation/billet#' + identifiant)
        const qr = retour.getByRole('img', { name: /QR code/ })
        if (valider) {
          await expect(retour.locator('main')).toContainText('Règlement validé')
          await expect(qr).toBeVisible()
        } else {
          await expect(retour.locator('main')).toContainText('Réservation introuvable')
          await expect(qr).toHaveCount(0)
        }
        await expect(retour.getByText('Justificatif envoyé')).toHaveCount(0)
        await expect(retour.getByRole('button', { name: 'Joindre un justificatif' })).toHaveCount(0)
        verifierConfidentialite(await retour.content(), original, chiffre)
      } finally {
        await retour.close()
      }
    })
  }
}
