import { test, expect, type APIRequestContext, type Page } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { validateContactValues } from '../lib/contact-values'

test('le numéro WhatsApp belge perd un seul zéro national après son indicatif', () => {
  const contact = { email: 'contact@example.test', note: '' }
  for (const [whatsapp, expected] of [
    ['+32 (0)475 12 34 56', '32475123456'],
    ['+32 0475 12 34 56', '32475123456'],
    ['+32 475 12 34 56', '32475123456'],
    ['32475123456', '32475123456'],
    ['+32 (0)4 123 45 67', '3241234567'],
    ['+39 06 1234 5678', '390612345678'],
    ['+1 202 555 0147', '12025550147'],
    ['', ''],
  ]) {
    expect(validateContactValues({ ...contact, whatsapp })).toEqual({
      ok: true, value: { ...contact, whatsapp: expected },
    })
  }
  for (const whatsapp of ['+32 00475 12 34 56', '+32 (0)475 12', '+32 475 12 34 56 78']) {
    expect(validateContactValues({ ...contact, whatsapp }).ok).toBe(false)
  }
})

test('la page admin invite le visiteur à se connecter et reste hors du référencement', async ({ page, request }) => {
  const response = await page.goto('/admin')
  expect(response?.status()).toBe(200)
  await expect(page.locator('meta[name="robots"][content*="noindex"]').first()).toBeAttached()
  const sitemap = await request.get('/sitemap.xml')
  expect(sitemap.ok()).toBe(true)
  expect(await sitemap.text()).not.toMatch(/<loc>[^<]*\/admin(?:[/?#<])/)

  const main = page.getByRole('main')
  const password = main.getByLabel('Mot de passe administrateur', { exact: true })
  const unavailable = main.getByRole('alert').filter({ hasText: /administration est momentanément indisponible/i })
  const inactive = main.getByRole('status').filter({ hasText: 'L’accès administrateur n’est pas encore activé.' })
  await expect(password.or(unavailable).or(inactive)).toBeVisible()
  if (await password.isVisible()) {
    const loginEmail = main.getByLabel('Adresse e-mail de connexion', { exact: true })
    await expect(loginEmail).toHaveAttribute('type', 'email')
    await expect(loginEmail).toHaveValue('')
  }
  await expect(main.locator('input[type="tel"], [name="revision"], [name="iban"]')).toHaveCount(0)
  await expect(main.getByRole('button', { name: /enregistrer|s’inscrire|créer un compte/i })).toHaveCount(0)
  await expect(main.getByRole('link', { name: /s’inscrire|créer un compte/i })).toHaveCount(0)
})

async function localAdmins(request: APIRequestContext, baseURL?: string) {
  for (const address of [baseURL, process.env.STUDIO_SUPABASE_URL]) {
    const url = address ? new URL(address) : undefined
    if (!url || url.hostname !== '127.0.0.1' || url.protocol !== 'http:') {
      throw new Error('Le site et Supabase simulé doivent tous deux utiliser http://127.0.0.1.')
    }
  }
  const health = await request.get(new URL('/health', process.env.STUDIO_SUPABASE_URL).href, { maxRedirects: 0 })
  expect(health.ok()).toBe(true)
  expect(await health.json()).toEqual({ fixture: 'studio-admin-supabase' })
  const secret = process.env.STUDIO_TEST_ADMIN_PASSWORD
  const emails = (process.env.STUDIO_ADMIN_EMAILS || process.env.STUDIO_ADMIN_EMAIL || '').split(',').map(value => value.trim().toLowerCase())
  if (!secret || !emails.every(email => email.endsWith('@example.test'))) {
    throw new Error('Le scénario nécessite le mot de passe de la fixture et des adresses @example.test.')
  }
  return { secret, emails }
}

async function signIn(page: Page, address: string, password: string) {
  await page.getByLabel('Adresse e-mail de connexion', { exact: true }).fill(address)
  await page.getByLabel('Mot de passe administrateur', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Se connecter', exact: true }).click()
}

// Les projets partagent la même ligne de contact. Un seul navigateur effectue les écritures.
if (process.env.STUDIO_TEST_ADMIN_LOCAL === '1') {
  test('deux administrateurs ont des sessions indépendantes et le compte visiteur reste exclu', async ({ browser, page, request, baseURL }, info) => {
    test.skip(info.project.name !== 'bureau', 'Vérifier les deux sessions une seule fois.')
    const { secret, emails } = await localAdmins(request, baseURL)
    test.skip(emails.length === 1, 'La configuration historique ne contient qu’une seule adresse.')
    expect(emails[1]).toBe('admin2@example.test')
    const other = await browser.newPage({ baseURL })
    try {
      await page.goto('/admin')
      const html = await page.content()
      for (const address of emails) expect(html).not.toContain(address)
      await signIn(page, 'visiteur@example.test', 'visiteur-local')
      await expect(page).toHaveURL(/[?&]status=login-error\b/)
      await expect(page.getByRole('main').getByRole('alert')).toContainText('Connexion refusée')
      await expect(page.locator('[name="revision"]')).toHaveCount(0)
      expect((await page.context().cookies()).some(cookie => cookie.name === 'studio360-admin')).toBe(false)

      await signIn(page, emails[0], secret)
      await expect(page.locator('input[name="revision"]')).toHaveCount(1)
      await other.goto('/admin')
      await signIn(other, emails[1], 'deuxieme-atelier-local')
      const save = other.getByRole('button', { name: 'Enregistrer les coordonnées', exact: true })
      await expect(save).toBeVisible()
      await page.getByRole('button', { name: 'Se déconnecter', exact: true }).click()
      await expect(page).toHaveURL(/[?&]status=signed-out\b/)
      await other.reload()
      await expect(save).toBeVisible()
      await other.getByRole('button', { name: 'Se déconnecter', exact: true }).click()
      await expect(other).toHaveURL(/[?&]status=signed-out\b/)
    } finally {
      await other.close()
    }
  })

  test('un administrateur gère les coordonnées tandis que les visiteurs gardent leur accès public', async ({ browser, page, request, baseURL }, testInfo) => {
    test.skip(testInfo.project.name !== 'bureau', 'Les écritures dans Supabase simulé sont vérifiées une fois.')
    const { secret, emails } = await localAdmins(request, baseURL)

    const visitor = await browser.newPage({ baseURL })
    const secondTab = await page.context().newPage()
    try {
      await page.goto('/admin')
      const password = page.getByLabel('Mot de passe administrateur', { exact: true })
      await expect(password).toHaveAttribute('type', 'password')
      await signIn(page, emails[0], randomUUID())
      await expect(page).toHaveURL(/[?&]status=login-error\b/)
      await expect(page.getByRole('main').getByRole('alert')).toContainText('Connexion refusée')
      await signIn(page, emails[0], secret)

      const email = page.locator('input[name="email"]')
      const whatsapp = page.locator('input[name="whatsapp"]')
      const note = page.locator('[name="note"]')
      const save = page.getByRole('button', { name: 'Enregistrer les coordonnées', exact: true })
      await expect(save).toBeVisible()
      const sessionCookie = (await page.context().cookies()).find(cookie => cookie.name === 'studio360-admin')
      expect(sessionCookie?.httpOnly).toBe(true)
      expect(sessionCookie?.sameSite).toBe('Strict')
      expect(sessionCookie?.path).toBe('/admin')
      const originalEmail = await email.inputValue()
      await visitor.goto('/admin')
      await expect(visitor.getByLabel('Mot de passe administrateur', { exact: true })).toBeVisible()
      await expect(visitor.locator('[name="revision"]')).toHaveCount(0)

      // Le serveur doit aussi rejeter une saisie invalide lorsque la validation HTML est désactivée.
      await email.fill('adresse-invalide')
      await save.evaluate(button => { (button as HTMLButtonElement).form!.noValidate = true })
      await save.click()
      await expect(page).toHaveURL(/[?&]status=invalid\b/)
      await page.goto('/admin')
      await expect(email).toHaveValue(originalEmail)

      await secondTab.goto('/admin')
      const secondSave = secondTab.getByRole('button', { name: 'Enregistrer les coordonnées', exact: true })
      await expect(secondSave).toBeVisible()
      const testEmail = `atelier-${randomUUID()}@example.test`
      await email.fill(testEmail)
      await whatsapp.fill('+32 (0)475 12 34 56')
      await note.fill('Une question sur votre premier atelier ?')
      await save.click()
      await expect(page).toHaveURL(/[?&]status=saved\b/)
      await page.reload()
      await expect(email).toHaveValue(testEmail)
      await expect(whatsapp).toHaveValue('32475123456')
      await expect(note).toHaveValue('Une question sur votre premier atelier ?')

      await secondTab.locator('input[name="email"]').fill('autre-adresse@example.test')
      await secondSave.click()
      await expect(secondTab).toHaveURL(/[?&]status=conflict\b/)
      await page.reload()
      await expect(email).toHaveValue(testEmail)
      await visitor.goto('/')
      const header = visitor.getByRole('banner')
      const contact = header.getByRole('link', { name: /^Contact/ })
      await expect(contact).toHaveAttribute('href', 'https://wa.me/32475123456')
      const footer = visitor.getByRole('contentinfo')
      await expect(footer.getByText('Une question sur votre premier atelier ?', { exact: true })).toBeVisible()
      await expect(footer.getByRole('link', { name: testEmail, exact: true })).toHaveAttribute('href', `mailto:${testEmail}`)

      // L’URL affiche déjà « saved » depuis le premier enregistrement.
      // Seule la nouvelle révision confirme que le retrait a été traité.
      const revision = page.locator('input[name="revision"]')
      const previous = await revision.inputValue()
      await whatsapp.fill('')
      await save.click()
      await expect(revision).not.toHaveValue(previous)
      await expect(page).toHaveURL(/[?&]status=saved\b/)
      await visitor.reload()
      await expect(header.locator('a[href^="https://wa.me/"]')).toHaveCount(0)
      await expect(footer.locator('a[href^="https://wa.me/"]')).toHaveCount(0)
      await expect(contact).toHaveAttribute('href', `mailto:${testEmail}`)

      await page.getByRole('button', { name: 'Se déconnecter', exact: true }).click()
      await expect(page).toHaveURL(/[?&]status=signed-out\b/)
      expect((await page.context().cookies()).some(cookie => cookie.name === 'studio360-admin')).toBe(false)
      await expect(password).toBeVisible()
      await secondTab.reload()
      await expect(secondTab.getByLabel('Mot de passe administrateur', { exact: true })).toBeVisible()
      await expect(secondSave).toHaveCount(0)
    } finally {
      await secondTab.close()
      await visitor.close()
    }
  })

  test('une invitation exige deux saisies identiques et ne sert qu’une fois', async ({ page, request, baseURL }, info) => {
    test.skip(info.project.name !== 'bureau', 'Une seule activation par simulateur.')
    const { emails } = await localAdmins(request, baseURL)
    test.skip(emails[1] !== 'admin2@example.test', 'Le second compte local est nécessaire.')
    const invitation = 'invitation-fictive-' + '0'.repeat(32)
    const path = '/admin/activer#invitation=' + invitation
    const password = randomUUID()
    const alert = page.getByRole('main').getByRole('alert')
    async function activate(confirm: string, value = password as string) {
      await page.getByLabel('Nouveau mot de passe').fill(value)
      await page.getByLabel('Confirmez votre mot de passe').fill(confirm)
      await page.getByRole('button', { name: 'Activer mon accès' }).click()
    }
    await page.goto('/admin/activer')
    await expect(alert).toContainText('lien personnel')
    await page.goto(path)
    await expect(page).toHaveURL(/\/admin\/activer$/)
    expect(await page.content()).not.toContain(invitation)
    await activate(randomUUID())
    await expect(alert).toContainText('identiques')
    await activate('refus-du-simulateur', 'refus-du-simulateur')
    await expect(alert).toContainText('non enregistré')
    expect((await page.context().cookies()).some(cookie => cookie.name === 'studio360-admin')).toBe(false)
    await activate(password)
    await expect(page).toHaveURL(/\/admin$/)
    expect((await page.context().cookies()).some(cookie => cookie.name === 'studio360-activation')).toBe(false)
    await page.getByRole('button', { name: 'Se déconnecter', exact: true }).click()
    await expect(page).toHaveURL(/[?&]status=signed-out\b/)
    await page.goto(path)
    await activate(password)
    await expect(alert).toContainText('déjà servi')
    await page.goto('/admin')
    await signIn(page, emails[1], password)
    await expect(page.locator('input[name="revision"]')).toHaveCount(1)
  })
}
