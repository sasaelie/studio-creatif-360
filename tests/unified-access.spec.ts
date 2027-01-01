import { expect, test, type Page } from '@playwright/test'

const fixture = 'http://127.0.0.1:3388'
const admin = (process.env.STUDIO_ADMIN_EMAILS || process.env.STUDIO_ADMIN_EMAIL || '').split(',')[0].trim().toLowerCase()
const password = process.env.STUDIO_TEST_ADMIN_PASSWORD ?? ''

async function login(page: Page, path: string, address: string, secret: string) {
  await page.goto(path)
  const main = page.getByRole('main')
  await main.locator('input[name=email]').fill(address)
  await main.locator('input[name=password]').fill(secret)
  await main.getByRole('button', { name: 'Se connecter', exact: true }).click()
}

async function memberLinks(page: Page) {
  const main = page.getByRole('main')
  for (const section of ['reservations', 'ateliers', 'messages', 'cercle?vue=mes-creations', 'cercle', 'profil']) {
    await expect(main.locator('a[href="/espace/' + section + '"]')).toBeVisible()
  }
}

if (process.env.STUDIO_TEST_ADMIN_LOCAL === '1') {
  test.beforeEach(async ({ baseURL, request }, info) => {
    test.skip(info.project.name !== 'mobile', 'Le profil partagé de démonstration est complété sur mobile.')
    test.setTimeout(110000)
    if (baseURL !== 'http://127.0.0.1:3120' || process.env.STUDIO_SUPABASE_URL !== fixture ||
        process.env.VERCEL_ENV === 'production' || !admin.endsWith('@example.test') || !password) {
      throw new Error('Ce scénario nécessite le simulateur local et des comptes fictifs.')
    }
    const health = await request.get(fixture + '/health', { maxRedirects: 0 })
    expect(await health.json()).toEqual({ fixture: 'studio-admin-supabase' })
  })

  test('l’équipe peut passer de Mon espace à Administration dans les deux sens et se déconnecter partout', async ({ page }) => {
    const main = page.getByRole('main')
    const manage = main.locator('a[href="/admin"]')
    const revision = main.locator('input[name=revision]')
    const leave = main.getByRole('button', { name: 'Se déconnecter' })
    const loginField = main.locator('input[name=password]')

    await login(page, '/espace', admin, password)
    await memberLinks(page)
    await expect(manage).toBeVisible()
    await manage.click()
    await expect(revision).toHaveCount(1)
    await main.locator('a[href="/espace"]').click()
    await memberLinks(page)

    const open = main.getByRole('button', { name: 'Ouvrir mon espace' })
    if (await open.isVisible()) {
      await main.locator('a[href="/espace/reservations"]').click()
      await expect(main.locator('#completer')).toBeInViewport()
      await main.locator('input[name=first]').fill('Ana')
      await main.locator('input[name=last]').fill('Exemple')
      await main.locator('input[name=adult]').check()
      await open.click()
    }
    await expect(main.locator('h1')).toContainText('Ana')
    await expect(main.locator('h1')).toBeInViewport({ ratio: 1 })
    await main.locator('a[href="/espace/reservations"]').click()
    await expect(main.getByText('Aucune réservation à venir.')).toBeVisible()
    await expect(main).not.toContainText('Lina')
    await main.locator('a[href="/espace"]').click()
    await leave.click()
    await expect(loginField).toBeVisible()
    expect((await page.context().cookies()).filter(c => ['studio360-member', 'studio360-admin'].includes(c.name))).toHaveLength(0)

    await login(page, '/admin', admin, password)
    await expect(revision).toHaveCount(1)
    await main.locator('a[href="/espace"]').click()
    await expect(main.locator('h1')).toContainText('Ana')
    await manage.click()
    await expect(revision).toHaveCount(1)
    await leave.click()
    await expect(loginField).toBeVisible()
    await page.goto('/espace')
    await expect(loginField).toBeVisible()
  })

  test('un élève voit sa réservation, sans accès administrateur, et doit se reconnecter après expiration', async ({ page, request }) => {
    const main = page.getByRole('main')
    await login(page, '/espace', 'eleve@example.test', 'eleve-du-simulateur')
    await expect(main.locator('h1')).toContainText('Lina')
    await memberLinks(page)
    await expect(main.locator('a[href^="/admin"]')).toHaveCount(0)
    await page.goto('/admin')
    await expect(main.locator('input[name=revision], a[href="/admin/seances"]')).toHaveCount(0)
    await page.goto('/espace/reservations')
    await expect(main.locator('article')).toContainText('Lina')
    const expired = await request.post(fixture + '/test/expire-pupil', {
      headers: { apikey: 'sb_publishable_studio_qa_local' }, maxRedirects: 0,
    })
    expect(expired.status()).toBe(204)
    await page.reload()
    await expect(main.locator('input[name=password]')).toBeVisible()
    await expect(main).not.toContainText('Lina')
  })
}
