import { expect, test, type Page } from '@playwright/test'

const projets = ['anniversaire', 'kimono', 'training', 'djellaba']
const fiche = (projet: string) => projet === 'anniversaire' ? '/ateliers/anniversaire' : '/ateliers/prives/' + projet
const bouton = (page: Page) => page.getByRole('main').getByRole('button', { name: /^À venir/i })
const statistiques = '/admin/statistiques'

test('les quatre fiches présentent leur bouton sans envoyer de demande ni ouvrir de réservation', async ({ page }) => {
  const envois: string[] = []
  page.on('request', requete => {
    if (requete.method() === 'POST' || requete.url().startsWith('https://wa.me/')) envois.push(requete.url())
  })
  const main = page.getByRole('main')
  for (const projet of projets) {
    await page.goto(fiche(projet))
    await expect(bouton(page)).toBeVisible()
    await expect(main.locator('a[href^="mailto:"], a[href^="https://wa.me/"], a[href*="/reservation"], [data-seances]')).toHaveCount(0)
    await expect(main.locator('input[type=email], input[type=tel]')).toHaveCount(0)
  }
  expect(envois).toEqual([])
})

test('les statistiques ne sont pas accessibles au public', async ({ page }) => {
  await page.goto(statistiques)
  await expect(page).toHaveURL(/\/admin(?:[?#].*)?$/)
  await expect(page.locator('main [data-project], a[href="/admin/statistiques"]')).toHaveCount(0)
})

if (process.env.STUDIO_TEST_ADMIN_LOCAL === '1') {
  test.use({ hasTouch: true })

  test('un seul intérêt par projet, même après double clic, réponse perdue ou rechargement', async ({ browser, page, request, baseURL }, info) => {
    test.skip(info.project.name !== 'mobile', 'Les navigateurs partagent les mêmes compteurs locaux.')
    test.setTimeout(120000)
    const fixture = 'http://127.0.0.1:3388'
    const email = (process.env.STUDIO_ADMIN_EMAILS || process.env.STUDIO_ADMIN_EMAIL || '').split(',')[0].trim()
    const password = process.env.STUDIO_TEST_ADMIN_PASSWORD
    if (baseURL !== 'http://127.0.0.1:3120' || process.env.STUDIO_SUPABASE_URL !== fixture ||
        process.env.VERCEL_ENV === 'production' || !email.endsWith('@example.test') || !password) {
      throw new Error('Ce scénario nécessite le simulateur local et un compte fictif.')
    }
    const health = await request.get(fixture + '/health', { maxRedirects: 0 })
    expect(await health.json()).toEqual({ fixture: 'studio-admin-supabase' })

    const admin = await browser.newPage({ baseURL, reducedMotion: 'reduce' })
    try {
      await admin.goto('/admin')
      await admin.getByLabel('Adresse e-mail de connexion', { exact: true }).fill(email)
      await admin.getByLabel('Mot de passe administrateur', { exact: true }).fill(password)
      await admin.getByRole('button', { name: 'Se connecter', exact: true }).click()
      await admin.getByRole('link', { name: 'Statistiques' }).click()
      await expect(admin).toHaveURL(statistiques)
      const compteurs = projets.map(projet => admin.locator(`[data-project="${projet}"] dd`))
      const attendus = await Promise.all(compteurs.map(async compteur => Number(await compteur.innerText())))
      const main = page.getByRole('main')
      const merci = main.getByRole('button').filter({ hasText: /Merci\s*!/i })

      for (let index = 0; index < projets.length; index++) {
        const projet = projets[index]
        await page.goto(fiche(projet))
        await expect(bouton(page)).toBeEnabled()
        if (projet === 'kimono') {
          // La requête aboutit, seule sa réponse se perd. Réessayer doit conserver le même identifiant.
          let perdre = true
          await page.route(url => url.origin === baseURL && url.pathname === fiche(projet), async route => {
            if (!perdre || route.request().method() !== 'POST') return route.continue()
            perdre = false
            await route.fetch({ maxRedirects: 0 })
            await route.abort()
          })
          await bouton(page).tap()
          await expect(main.getByRole('alert')).toBeVisible()
          await expect(main.getByRole('button', { name: 'Réessayer' })).toBeEnabled()
          await admin.reload()
          await expect(compteurs[index]).toHaveText(String(attendus[index] + 1))
        }
        if (projet === 'kimono') await main.getByRole('button', { name: 'Réessayer' }).tap()
        else if (projet === 'anniversaire') await bouton(page).dblclick()
        else await bouton(page).tap()
        await expect(merci).toBeDisabled()
        await expect(main).toContainText(/Votre intérêt est enregistré/i)
        await expect(page).toHaveURL(fiche(projet))
        await page.reload()
        await expect(merci).toBeDisabled()
        await admin.reload()
        attendus[index]++
        await Promise.all(compteurs.map((compteur, i) => expect(compteur).toHaveText(String(attendus[i]))))
      }

      // Un autre navigateur peut participer même si le stockage local est bloqué.
      const prive = await browser.newPage({ baseURL, reducedMotion: 'reduce' })
      try {
        await prive.addInitScript(() => {
          const bloque = () => { throw new DOMException('Stockage refusé', 'SecurityError') }
          Object.defineProperty(window, 'localStorage', { get: bloque })
          Object.defineProperty(navigator, 'locks', { get: bloque })
        })
        await prive.goto(fiche('anniversaire'))
        await bouton(prive).press('Enter')
        await expect(prive.getByRole('button', { name: /Merci/i })).toBeDisabled()
        await admin.reload()
        await expect(compteurs[0]).toHaveText(String(attendus[0] + 1))
      } finally { await prive.close() }
    } finally { await admin.close() }
  })
}
