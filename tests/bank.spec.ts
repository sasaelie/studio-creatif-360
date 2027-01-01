import { expect, test, type Page } from '@playwright/test'
import { formatIban, validateBank } from '../lib/bank-values'

const api = 'http://127.0.0.1:37391'
const original = { beneficiary: 'Atelier Églantine ASBL', iban: 'BE71 0961 2345 6769' }
const replacement = { beneficiary: 'Les Pivoines ASBL', iban: 'BE62 5100 0754 7061' }

test('les coordonnées de virement sont normalisées et une erreur de saisie est refusée', () => {
  const parsed = validateBank({ ...original, iban: original.iban.toLowerCase() })
  expect(parsed).toEqual({ ...original, iban: 'BE71096123456769' })
  expect(formatIban(parsed!.iban)).toBe(original.iban)
  expect(validateBank({ ...original, beneficiary: '  ' })).toBeNull()
  expect(validateBank({ ...original, beneficiary: 'Atelier\nStudio' })).toBeNull()
  for (const iban of ['', 'BE71 0961 2345 6768', 'BE00 0000 0000 0000', 'BE71 0961 2345 6769 1']) {
    expect(validateBank({ ...original, iban })).toBeNull()
  }
})

async function openSettings(page: Page) {
  await page.goto('/admin')
  await page.getByLabel('Adresse e-mail de connexion', { exact: true }).fill('admin@example.test')
  await page.getByLabel('Mot de passe administrateur').fill('atelier-local-essai')
  await page.getByRole('button', { name: 'Se connecter' }).click()
  await page.getByRole('link', { name: 'Virements', exact: true }).click()
  await expect(page).toHaveURL(/\/admin\/virements$/)
}

async function preview(page: Page, account: typeof original) {
  await page.locator('[name=beneficiary]').fill(account.beneficiary)
  await page.locator('[name=iban]').fill(account.iban)
  await page.getByRole('button', { name: 'Vérifier les coordonnées' }).click()
}

async function save(page: Page, account: typeof original) {
  await preview(page, account)
  await page.getByRole('button', { name: 'Confirmer et enregistrer' }).click()
  await expect(page).toHaveURL(/status=saved/)
  await page.reload()
  await expect(page.locator('[name=beneficiary]')).toHaveValue(account.beneficiary)
  await expect(page.locator('[name=iban]')).toHaveValue(account.iban)
}

async function noAccount(page: Page) {
  // Inclure les données de rendu transmises au navigateur, même si elles sont masquées.
  const content = await page.content()
  for (const account of [original, replacement]) {
    expect(content).not.toContain(account.beneficiary)
    expect(content.replace(/\s/g, '')).not.toContain(account.iban.replaceAll(' ', ''))
  }
}

async function submitTransfer(page: Page, first: string) {
  await page.locator('[name=first]').fill(first)
  await page.locator('[name=last]').fill('Exemple')
  await page.locator('[name=email]').fill(first.toLowerCase() + '@example.test')
  await page.locator('[name=privacy]').check()
  await page.getByRole('button', { name: 'Confirmer ma place' }).tap()
}

if (process.env.STUDIO_E2E === '1') {
  test.beforeEach(async ({ request, baseURL }, info) => {
    test.skip(info.project.name !== 'mobile', 'La fixture est partagée avec les tests de réservation.')
    test.setTimeout(90_000)
    if (baseURL !== 'http://127.0.0.1:3120' || process.env.STUDIO_SUPABASE_URL !== api ||
        process.env.STUDIO_SUPABASE_PUBLISHABLE_KEY !== 'studio-local-publishable' ||
        (process.env.STUDIO_ADMIN_EMAILS || process.env.STUDIO_ADMIN_EMAIL)?.split(',')[0].trim() !== 'admin@example.test' ||
        process.env.VERCEL_ENV === 'production') {
      throw new Error('[bank.spec.ts > configuration] Le site et les données de test doivent être locaux.')
    }
    const reset = await request.post(api + '/reset', { headers: { 'x-studio-test': 'reservation' }, maxRedirects: 0 })
    expect(reset.ok()).toBe(true)
    expect(await reset.json()).toEqual({ fixture: 'studio-reservation' })
  })

  test('les coordonnées sont privées et une erreur ou une version périmée ne les remplace pas', async ({ page }) => {
    await page.goto('/admin/virements')
    await expect(page).toHaveURL(/\/admin$/)
    await expect(page.locator('[name=iban]')).toHaveCount(0)
    await openSettings(page)
    await expect(page.locator('meta[name=robots][content*="noindex"]').first()).toBeAttached()
    const second = await page.context().newPage()
    await second.goto('/admin/virements')
    await expect(second.locator('[name=iban]')).toBeVisible()
    await save(page, original)
    await preview(page, { ...replacement, iban: 'BE62 5100 0754 7062' })
    await expect(page.getByRole('alert').filter({ hasText: /IBAN/i })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Confirmer et enregistrer' })).toHaveCount(0)
    await preview(second, replacement)
    await second.getByRole('button', { name: 'Confirmer et enregistrer' }).click()
    await expect(second).toHaveURL(/status=conflict/)
    await page.reload()
    await expect(page.locator('[name=iban]')).toHaveValue(original.iban)
    await expect(page.locator('[name=beneficiary]')).toHaveValue(original.beneficiary)
  })

  test('choisir le virement révèle le compte et une modification préserve les demandes déjà envoyées', async ({
    page, browser, baseURL, viewport,
  }) => {
    const errors: string[] = []
    page.on('pageerror', error => errors.push(error.message))
    await openSettings(page)
    await save(page, original)
    await page.goto('/admin/seances')
    await page.getByRole('button', { name: 'Créer un atelier' }).click()
    const form = page.locator('#nouvelle')
    const date = new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10)
    await form.getByRole('button', { name: 'Adultes' }).click()
    await form.locator('[name=date]').fill(date)
    await form.locator('[name=time]').fill('15:00')
    await form.locator('[name=end]').fill('17:00')
    await form.getByRole('checkbox', { name: 'Virement bancaire' }).check()
    await form.getByRole('button', { name: 'Publier la séance' }).click()
    await expect(page).toHaveURL(/status=created/)

    const visitor = await browser.newPage({ baseURL, viewport, isMobile: true, hasTouch: true, reducedMotion: 'reduce' })
    visitor.on('pageerror', error => errors.push(error.message))
    try {
      await visitor.goto('/admin/virements')
      await expect(visitor).toHaveURL(/\/admin$/)
      await noAccount(visitor)
      await visitor.goto('/')
      await noAccount(visitor)
      await visitor.goto('/reservation/billet')
      await noAccount(visitor)
      await visitor.goto('/reservation')
      const day = visitor.locator('[data-date="' + date + '"]')
      await day.tap()
      const transfer = visitor.getByRole('radio', { name: 'Virement bancaire' })
      const onSite = visitor.getByRole('radio', { name: 'Sur place' })
      const account = visitor.getByRole('region', { name: 'Coordonnées de virement' })
      await expect(onSite).toBeChecked()
      await noAccount(visitor)
      await transfer.check()
      await expect(account).toContainText(original.iban)
      await expect(account).toContainText(original.beneficiary)
      await onSite.check()
      await expect(account).toHaveCount(0)
      await transfer.check()
      await expect(account).toContainText(original.iban)
      await submitTransfer(visitor, 'Lou')
      const ticket = visitor.getByRole('article', { name: 'Détails de la réservation' })
      await expect(ticket).toContainText(original.iban)
      await ticket.getByRole('link', { name: 'Suivre ma réservation' }).tap()
      await expect(visitor).toHaveURL(/\/reservation\/billet#/)
      await expect(ticket).toContainText(original.beneficiary)

      await page.getByRole('link', { name: 'Virements', exact: true }).click()
      await save(page, replacement)
      await visitor.reload()
      await expect(ticket).toContainText(original.iban)
      await expect(ticket).not.toContainText(replacement.iban)
      await visitor.goto('/reservation')
      await day.tap()
      await transfer.check()
      await expect(account).toContainText(replacement.iban)
      await expect(account).toContainText(replacement.beneficiary)
      await expect(account).not.toContainText(original.iban)
      expect(await visitor.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1)
      expect(errors).toEqual([])
      await submitTransfer(visitor, 'Camille')
      await expect(ticket).toContainText(replacement.iban)
      await expect(ticket).not.toContainText(original.iban)
    } finally {
      await visitor.close()
    }
  })
}
