import { expect, test, type Page } from '@playwright/test'
import { parsePaypalMe, paypalLink } from '../lib/paypal'

const profile = 'AtelierTest360'
const original = 'https://paypal.me/' + profile

test('PayPal.Me accepte un profil seul et reconstruit toujours une adresse publique sans paramètres', () => {
  for (const raw of [profile, original, 'www.paypal.me/' + profile, ' https://www.paypal.me/' + profile + '/ ']) {
    expect(parsePaypalMe(raw)).toBe(profile)
  }
  for (const raw of ['', 'a'.repeat(21), 'atelier@example.test', 'https://paypal.me/', 'https://paypal.me.test/Studio',
    'https://paypal.me@exemple.test/Studio', 'http://paypal.me/Studio', original + '/30EUR', original + '?a=30',
    original + '#autre', original + '\n', original + '%2Fautre']) {
    expect(parsePaypalMe(raw)).toBeNull()
  }
  expect(paypalLink(profile)).toBe(original)
  expect(() => paypalLink('atelier/test', 3000)).toThrow()
})

test('le lien de règlement utilise les centimes de la séance et la devise du Studio', () => {
  expect(paypalLink(profile, 3000)).toBe(original + '/30EUR')
  expect(paypalLink(profile, 2095)).toBe(original + '/20.95EUR')
  expect(paypalLink(profile, 1)).toBe(original + '/0.01EUR')
  for (const cents of [0, -1, 0.1, 50001, NaN, Infinity]) expect(() => paypalLink(profile, cents)).toThrow()
})

async function save(page: Page, link: string, conflict = false) {
  await page.locator('[name=paypal]').fill(link)
  await page.getByRole('button', { name: 'Vérifier le lien' }).click()
  await expect(page.getByRole('link', { name: /Ouvrir le profil PayPal/ })).toHaveAttribute('href', link)
  const approval = page.getByRole('checkbox', { name: /profil appartient à l’ASBL/ })
  await expect(approval).not.toBeChecked()
  await expect(approval).toHaveJSProperty('required', true)
  await approval.check()
  await page.getByRole('button', { name: 'Confirmer et enregistrer' }).click()
  await expect(page).toHaveURL(conflict ? /status=conflict/ : /status=saved/)
}

if (process.env.STUDIO_E2E === '1') test.describe('PayPal sur le simulateur local', () => {
  test.beforeEach(async ({ baseURL, request, page }, info) => {
    test.skip(info.project.name !== 'mobile', 'La fixture est partagée avec les tests de réservation.')
    test.setTimeout(100_000)
    const api = 'http://127.0.0.1:37391'
    if (baseURL !== 'http://127.0.0.1:3120' || process.env.STUDIO_SUPABASE_URL !== api ||
        process.env.STUDIO_SUPABASE_PUBLISHABLE_KEY !== 'studio-local-publishable' ||
        (process.env.STUDIO_ADMIN_EMAILS || process.env.STUDIO_ADMIN_EMAIL)?.split(',')[0].trim() !== 'admin@example.test' ||
        process.env.VERCEL_ENV === 'production') throw new Error('Tests PayPal réservés au simulateur local.')
    const reset = await request.post(api + '/reset', { headers: { 'x-studio-test': 'reservation' }, maxRedirects: 0 })
    expect(reset.ok()).toBe(true)
    expect(await reset.json()).toEqual({ fixture: 'studio-reservation' })
    await page.goto('/admin/paypal')
    await expect(page).toHaveURL(/\/admin$/)
    await expect(page.locator('[name=paypal]')).toHaveCount(0)
    await page.getByLabel('Adresse e-mail de connexion', { exact: true }).fill('admin@example.test')
    await page.getByLabel('Mot de passe administrateur').fill('atelier-local-essai')
    await page.getByRole('button', { name: 'Se connecter' }).click()
    await page.getByRole('link', { name: 'PayPal', exact: true }).click()
    await expect(page.locator('[name=paypal]')).toHaveValue('')
  })

  test('le profil exige une validation, conserve la dernière révision et peut être désactivé', async ({ page }) => {
    await expect(page.locator('meta[name=robots][content*="noindex"]').first()).toBeAttached()
    await page.locator('[name=paypal]').fill(original + '/35EUR')
    await page.getByRole('button', { name: 'Vérifier le lien' }).click()
    await expect(page.getByRole('alert').filter({ hasText: /invalide/ })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Confirmer et enregistrer' })).toHaveCount(0)
    const other = await page.context().newPage()
    await other.goto('/admin/paypal')
    await expect(other.locator('[name=paypal]')).toHaveValue('')
    await save(page, original)
    await save(other, 'https://paypal.me/AtelierDeux', true)
    await expect(other.locator('[name=paypal]')).toHaveValue(original)
    await page.getByRole('button', { name: 'Désactiver PayPal' }).click()
    await page.getByRole('button', { name: 'Confirmer la désactivation' }).click()
    await expect(page).toHaveURL(/status=disabled/)
    await page.reload()
    await expect(page.locator('[name=paypal]')).toHaveValue('')
    await page.goto('/admin/seances')
    await page.getByRole('button', { name: 'Créer un atelier' }).click()
    await expect(page.locator('#nouvelle').getByRole('checkbox', { name: 'PayPal' })).toHaveCount(0)
  })

  test('le profil reste celui de la demande et le QR apparaît après validation du paiement', async ({
    page, browser, baseURL, viewport,
  }) => {
    await save(page, original)
    await page.goto('/admin/seances')
    await page.getByRole('button', { name: 'Créer un atelier' }).click()
    const form = page.locator('#nouvelle')
    const date = new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10)
    await form.getByRole('button', { name: 'Adultes' }).click()
    await form.locator('[name=date]').fill(date)
    await form.locator('[name=time]').fill('15:00')
    await form.getByRole('checkbox', { name: 'PayPal' }).check()
    await form.getByRole('button', { name: 'Publier la séance' }).click()
    await expect(page).toHaveURL(/status=created/)

    const visitor = await browser.newPage({ baseURL, viewport, isMobile: true, hasTouch: true, reducedMotion: 'reduce' })
    try {
      await visitor.goto('/reservation')
      expect(await visitor.content()).not.toContain(profile)
      await visitor.locator('[data-date="' + date + '"]').tap()
      await visitor.getByRole('radio', { name: 'PayPal' }).check()
      await visitor.locator('[name=first]').fill('Camille')
      await visitor.locator('[name=last]').fill('Exemple')
      await visitor.locator('[name=email]').fill('camille@example.test')
      await visitor.locator('[name=privacy]').check()
      const request = await visitor.locator('[name=request]').inputValue()
      const reference = 'SC-' + request.slice(0, 8).toUpperCase()
      await visitor.getByRole('button', { name: 'Passer au paiement' }).tap()
      const ticket = visitor.getByRole('article', { name: 'Détails de la réservation' })
      const qr = ticket.getByRole('img', { name: 'QR code pour consulter cette réservation' })
      await expect(ticket).toContainText('@' + profile)
      await expect(ticket).toContainText(/30\s*€/)
      await expect(ticket).toContainText(/Simulation/i)
      await expect(ticket).toContainText(reference)
      await expect(ticket.locator('a[href*="paypal" i]')).toHaveCount(0)
      await expect(qr).toHaveCount(0)
      await ticket.getByRole('link', { name: 'Suivre ma réservation' }).tap()
      await expect(visitor).toHaveURL(baseURL + '/reservation/billet#' + request)
      await page.goto('/admin/paypal')
      await save(page, 'https://paypal.me/AtelierDeux')
      await visitor.reload()
      await expect(ticket).toContainText('@' + profile)
      await expect(ticket).not.toContainText('AtelierDeux')
      await expect(qr).toHaveCount(0)

      await page.goto('/admin/seances')
      await page.getByRole('button', { name: '1 règlement à vérifier', exact: true }).click()
      const person = page.locator('[data-registration]').filter({ hasText: 'camille@example.test' })
      await expect(person).toContainText(reference)
      await expect(person.getByRole('button', { name: 'Envoyer la réservation' })).toHaveCount(0)
      await person.getByText('Confirmer le paiement PayPal', { exact: true }).click()
      await person.getByLabel('J’ai vérifié la réception du paiement.').check()
      await person.getByRole('button', { name: 'Confirmer le paiement', exact: true }).click()
      await expect(page).toHaveURL(/status=paid/)
      await visitor.reload()
      await expect(ticket).toContainText(reference)
      await expect(ticket).toContainText('Règlement reçu')
      await expect(qr).toBeVisible()
      await expect(ticket).not.toContainText('@' + profile)
    } finally {
      await visitor.close()
    }
  })
})
