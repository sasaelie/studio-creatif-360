import { expect, test } from '@playwright/test'

const api = 'http://127.0.0.1:37391'
const course = 'Petit sac à fleurs'
const email = 'parent-inscription@example.test'

// Une seule simulation en mémoire par lancement. Les autres projets Playwright sont en lecture seule.
if (process.env.STUDIO_E2E === '1') {
  test('publier, réserver puis rendre la dernière place depuis un téléphone', async ({
    browser, page, request, baseURL, viewport,
  }, info) => {
    test.skip(info.project.name !== 'mobile', 'La séance fictive est partagée entre les navigateurs.')
    test.setTimeout(90_000)
    if (baseURL !== 'http://127.0.0.1:3120' || process.env.STUDIO_SUPABASE_URL !== api ||
        process.env.STUDIO_SUPABASE_PUBLISHABLE_KEY !== 'studio-local-publishable' ||
        process.env.STUDIO_ADMIN_EMAIL !== 'admin@example.test' || process.env.VERCEL_ENV === 'production') {
      throw new Error('[reservation.spec.ts > configuration] Le site et les données de test doivent être locaux.')
    }
    const reset = await request.post(api + '/reset', { headers: { 'x-studio-test': 'reservation' }, maxRedirects: 0 })
    expect(reset.ok()).toBe(true)
    expect(await reset.json()).toEqual({ fixture: 'studio-reservation' })

    // Utiliser deux contextes empêche le navigateur du participant d’hériter du cookie admin.
    const visitor = await browser.newPage({ baseURL, viewport, hasTouch: true, isMobile: true, reducedMotion: 'reduce' })
    try {
      await page.goto('/admin')
      await expect(page.getByRole('contentinfo')).toContainText('contact-ateliers@example.test')
      await page.getByLabel('Mot de passe administrateur').fill('atelier-local-essai')
      await page.getByRole('button', { name: 'Se connecter' }).click()
      await page.getByRole('link', { name: 'Gérer les séances' }).click()
      await expect(page.locator('main')).toContainText('Aucune séance pour le moment')
      const form = page.locator('#nouvelle')
      await expect(form.locator('[name=audience]')).toHaveValue('enfants')
      await expect(form.locator('[name=minutes]')).toHaveValue('120')
      await expect(form.locator('[name=price]')).toHaveValue('20')
      const future = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10)
      await form.locator('[name=title]').fill(course)
      await form.locator('[name=date]').fill(future)
      await form.locator('[name=time]').fill('14:00')
      await form.locator('[name=capacity]').fill('2')
      await form.getByRole('button', { name: 'Publier la séance' }).click()
      await expect(page).toHaveURL(/status=created/)
      await expect(page.locator('article')).toContainText(course)

      await visitor.goto('/')
      const schedule = visitor.locator('#programme')
      await expect(schedule).toContainText(course)
      await expect(schedule).toContainText(/14[:h]00/)
      await expect(schedule.locator('iframe')).toHaveCount(0)
      await schedule.locator('summary').filter({ hasText: /Réserver/ }).tap()
      const requestId = await schedule.locator('[name=request]').inputValue()
      await schedule.locator('[name=first]').fill('Camille')
      await schedule.locator('[name=last]').fill('Exemple')
      await schedule.locator('[name=email]').fill(email)
      await schedule.locator('[name=phone]').fill('+32470123456')
      await schedule.locator('[name=guardian]').fill('André Exemple')
      const consent = schedule.locator('[name=parental]')
      await expect(consent).not.toBeChecked()
      await expect(consent).toHaveJSProperty('required', true)
      await consent.check()
      await schedule.locator('[name=privacy]').check()
      await schedule.getByRole('button', { name: 'Confirmer ma place' }).tap()
      await expect(visitor.locator('main')).toContainText('Votre place est réservée')
      await expect(schedule).toContainText('Dernière place')
      const again = schedule.getByRole('button', { name: 'Inscrire un autre enfant' })
      await again.tap()
      await expect(schedule.locator('[name=request]')).not.toHaveValue(requestId)
      await expect(schedule.locator('[name=first]')).toHaveValue('')
      await expect(consent).not.toBeChecked()
      await schedule.locator('[name=first]').fill('Lou')
      await schedule.locator('[name=last]').fill('Exemple')
      await schedule.locator('[name=email]').fill(email)
      await schedule.locator('[name=phone]').fill('+32470123456')
      await schedule.locator('[name=guardian]').fill('André Exemple')
      await consent.check()
      await schedule.locator('[name=privacy]').check()
      await schedule.getByRole('button', { name: 'Confirmer ma place' }).tap()
      await expect(schedule).toContainText('Votre place est réservée')
      await expect(again).toHaveCount(0)
      await visitor.goto('/reservation')
      await expect(visitor.locator('main')).toContainText(course)
      await expect(visitor.locator('main')).toContainText(/Complet/i)
      await expect(visitor.locator('main [name=first]')).toHaveCount(0)
      expect(await visitor.content()).not.toContain(email)
      await visitor.goto('/admin/seances')
      await expect(visitor).toHaveURL(/\/admin$/)
      expect(await visitor.content()).not.toContain(email)

      await page.reload()
      const session = page.locator('article').filter({ hasText: course })
      await session.getByText('Voir les inscrits (2)', { exact: true }).click()
      await expect(session).toContainText('Camille Exemple')
      await expect(session).toContainText('André Exemple')
      await expect(session.getByText(email, { exact: true })).toHaveCount(2)
      await session.getByRole('button', { name: 'Fermer les inscriptions' }).click()
      await expect(page).toHaveURL(/status=closed/)
      await visitor.goto('/reservation')
      await expect(visitor.locator('main')).not.toContainText(course)
      await session.getByRole('button', { name: 'Rouvrir les inscriptions' }).click()
      await expect(page).toHaveURL(/status=opened/)
      await visitor.reload()
      await expect(visitor.locator('main')).toContainText(course)
      await expect(visitor.locator('main')).toContainText(/Complet/i)

      const person = session.getByRole('listitem').filter({ hasText: 'Camille Exemple' })
      const release = person.getByText('Libérer la place', { exact: true })
      if (!await release.isVisible()) await session.getByText('Voir les inscrits (2)', { exact: true }).click()
      await release.click()
      await person.getByLabel('Je confirme le retrait de cette inscription').check()
      await person.getByRole('button', { name: 'Confirmer le retrait' }).click()
      await expect(page).toHaveURL(/status=released/)
      await expect(session).not.toContainText('Camille Exemple')
      await expect(session).toContainText('Lou Exemple')
      await visitor.goto('/')
      await expect(schedule).toContainText(course)
      await expect(schedule.locator('summary').filter({ hasText: /Réserver/ })).toBeVisible()
    } finally {
      await visitor.close()
    }
  })
}
