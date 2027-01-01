import { expect, test, type Page, type WebSocketRoute } from '@playwright/test'

const api = 'http://127.0.0.1:37391'
const iban = 'BE68539007547034'

// Protocole Phoenix 1.0 de Realtime. Aucun socket ne rejoint un serveur.
function relaisLocal() {
  const abonnements = new Map<WebSocketRoute, Set<string>>()
  const messages: string[] = []

  async function installer(page: Page) {
    await page.route('**/*', route => {
      const { origin } = new URL(route.request().url())
      return origin === 'http://127.0.0.1:3120' ? route.continue() : route.abort()
    })
    await page.routeWebSocket(() => true, socket => {
      const url = new URL(socket.url())
      expect(url.origin + url.pathname).toBe('ws://127.0.0.1:37391/realtime/v1/websocket')
      expect(url.searchParams.get('vsn')).toBe('1.0.0')
      const topics = new Set<string>()
      abonnements.set(socket, topics)
      socket.onClose(() => { abonnements.delete(socket) })
      socket.onMessage(raw => {
        const { topic, event, payload, ref, join_ref } = JSON.parse(raw.toString())
        if (event === 'phx_join') topics.add(topic)
        if (event === 'phx_leave') topics.delete(topic)
        if (event === 'broadcast') {
          expect(topics.has(topic)).toBe(true)
          messages.push(raw.toString())
          abonnements.forEach((autres, destinataire) => {
            if (destinataire !== socket && autres.has(topic)) {
              destinataire.send(JSON.stringify({ topic, event, payload, ref: null }))
            }
          })
        }
        if (ref != null) {
          socket.send(JSON.stringify({
            topic, event: 'phx_reply', ref, join_ref, payload: { status: 'ok', response: {} },
          }))
        }
      })
    })
  }
  return { installer, messages }
}

async function captureFictive(page: Page) {
  const png = await page.evaluate(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 720
    canvas.height = 480
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#008040'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.fillStyle = '#ff0000'
    ctx.fillRect(0, 228, canvas.width, 24)
    return canvas.toDataURL('image/png').split(',')[1]
  })
  return { name: 'releve-personnel.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') }
}

if (process.env.STUDIO_E2E === '1' && process.env.STUDIO_BANK_IBAN === iban) {
  test('un justificatif masqué se consulte en direct sans confirmer le paiement', async ({
    page, browser, baseURL, viewport, request,
  }, info) => {
    test.skip(info.project.name !== 'mobile', 'La séance fictive est partagée entre les navigateurs.')
    test.setTimeout(100_000)
    if (baseURL !== 'http://127.0.0.1:3120' || process.env.STUDIO_SUPABASE_URL !== api ||
        process.env.STUDIO_SUPABASE_PUBLISHABLE_KEY !== 'studio-local-publishable' ||
        (process.env.STUDIO_ADMIN_EMAILS || process.env.STUDIO_ADMIN_EMAIL)?.split(',')[0].trim() !== 'admin@example.test' ||
        process.env.VERCEL_ENV === 'production') throw new Error('Partage réservé au simulateur local.')
    const reset = await request.post(api + '/reset', { headers: { 'x-studio-test': 'reservation' }, maxRedirects: 0 })
    expect(await reset.json()).toEqual({ fixture: 'studio-reservation' })

    const visiteur = await browser.newPage({ baseURL, viewport, isMobile: true, hasTouch: true, reducedMotion: 'reduce' })
    const relais = relaisLocal()
    const email = 'preuve-directe@example.test'
    const date = new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10)
    try {
      await Promise.all([relais.installer(page), relais.installer(visiteur)])
      await page.goto('/admin')
      await page.getByLabel('Adresse e-mail de connexion', { exact: true }).fill('admin@example.test')
      await page.getByLabel('Mot de passe administrateur').fill('atelier-local-essai')
      await page.getByRole('button', { name: 'Se connecter' }).click()
      await page.getByRole('link', { name: 'Gérer les séances' }).click()
      await page.getByRole('button', { name: 'Créer un atelier' }).click()
      const form = page.locator('#nouvelle')
      await form.getByRole('button', { name: 'Adultes' }).click()
      await form.locator('[name=date]').fill(date)
      await form.locator('[name=time]').fill('15:00')
      await form.getByRole('checkbox', { name: 'Virement bancaire' }).check()
      await form.getByRole('checkbox', { name: 'Sur place' }).uncheck()
      await form.getByRole('button', { name: 'Publier la séance' }).click()
      await expect(page).toHaveURL(/status=created/)

      await visiteur.goto('/reservation')
      await visiteur.locator('[data-date="' + date + '"]').tap()
      await visiteur.locator('[name=first]').fill('Lucie')
      await visiteur.locator('[name=last]').fill('Exemple')
      await visiteur.locator('[name=email]').fill(email)
      await visiteur.locator('[name=privacy]').check()
      const identifiant = await visiteur.locator('[name=request]').inputValue()
      await visiteur.getByRole('button', { name: 'Passer au paiement' }).tap()
      await visiteur.getByRole('link', { name: 'Suivre ma réservation' }).tap()
      await expect(visiteur).toHaveURL(baseURL + '/reservation/billet#' + identifiant)

      await page.reload()
      await page.getByRole('button', { name: '1 règlement à vérifier', exact: true }).click()
      const personne = page.locator('[data-registration]').filter({ hasText: email })
      await personne.getByRole('button', { name: 'Voir une preuve en direct' }).click()
      await visiteur.getByRole('button', { name: 'Montrer mon virement en direct' }).tap()
      const fichier = await captureFictive(visiteur)
      const choisir = visiteur.getByLabel('Choisir ma capture')
      await choisir.setInputFiles({ ...fichier, buffer: Buffer.from('pas une image') })
      await expect(visiteur.getByText('Choisissez une image JPEG ou PNG lisible.')).toBeVisible()
      await choisir.setInputFiles(fichier)
      await visiteur.locator('canvas[aria-label="Masquer une ligne"]').tap()
      const afficher = visiteur.getByRole('button', { name: 'Montrer ma preuve' })
      const preuve = page.locator('canvas[aria-label="Justificatif en direct"]')
      await expect(afficher).toBeDisabled()
      await expect(preuve).toBeHidden()
      await visiteur.getByRole('checkbox', { name: /J’ai masqué mon IBAN/ }).check()
      await expect(afficher).toBeEnabled({ timeout: 12_000 })
      expect(await visiteur.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1)
      const avant = relais.messages.length
      await afficher.tap()
      await expect(preuve).toBeVisible({ timeout: 12_000 })
      // La zone verte a été transmise, la ligne rouge centrale a disparu.
      await expect.poll(() => preuve.evaluate((canvas: HTMLCanvasElement) => {
        const ctx = canvas.getContext('2d')!
        const pixel = (y: number) => ctx.getImageData(canvas.width / 2, y, 1, 1).data
        const haut = pixel(canvas.height / 4)
        const centre = pixel(canvas.height / 2)
        return haut[1] > 90 && haut[0] < 50 &&
          centre[3] === 255 && centre[0] < 80 && centre[1] < 80 && centre[2] < 80
      })).toBe(true)
      expect(relais.messages.length).toBeGreaterThan(avant)
      const echanges = relais.messages.join('\n')
      for (const valeur of [identifiant, fichier.name, fichier.buffer.toString('base64'), email, iban]) {
        expect(echanges.includes(valeur)).toBe(false)
      }
      expect(/Lucie|Exemple|BE68 5390|data:image|iVBORw0KGgo|"\/9j\/|UklGR.{7}V0VCU/.test(echanges)).toBe(false)

      await expect(visiteur.getByText(/L’équipe a vu la preuve/)).toBeVisible()
      await expect(visiteur.locator('canvas[aria-label="Masquer une ligne"]')).toHaveCount(0)
      await page.getByRole('button', { name: 'Fermer et effacer' }).click()
      await expect(preuve).toHaveCount(0)
      await expect(personne).toContainText('Virement bancaire · À vérifier')
      await visiteur.reload()
      await expect(visiteur.getByRole('article', { name: 'Détails de la réservation' })).toContainText('En attente')
      await expect(visiteur.getByRole('img', { name: /QR code/ })).toHaveCount(0)
      await personne.getByText('Confirmer le virement', { exact: true }).click()
      await personne.getByLabel(/J’ai vérifié le virement ou la preuve/).check()
      await personne.getByRole('button', { name: 'Confirmer le paiement' }).click()
      await expect(page).toHaveURL(/status=paid/)
      await visiteur.reload()
      await expect(visiteur.getByRole('img', { name: /QR code/ })).toBeVisible()
      await expect(visiteur.getByText('Montrer mon virement en direct')).toHaveCount(0)
    } finally {
      await visiteur.close()
    }
  })
}
