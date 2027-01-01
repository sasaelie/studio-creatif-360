import { expect, test, type Locator } from '@playwright/test'

test('Mon espace est le seul accès du menu et fonctionne au clavier', async ({ page }) => {
  await page.goto('/')
  const header = page.getByRole('banner')
  const trigger = header.getByRole('button', { name: 'Menu', exact: true })
  const compact = await trigger.isVisible()
  if (compact) await trigger.click()
  const nav = header.getByRole('navigation', { name: compact ? 'Navigation mobile' : 'Navigation principale' })
  const link = nav.getByRole('link', { name: 'Mon espace', exact: true })
  await expect(nav.locator('a[href="/admin"]')).toHaveCount(0)
  await expect(link).toHaveAttribute('href', '/espace')
  await expect(link).toBeInViewport()
  await link.focus()
  await expect(link).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/espace$/)
  await expect(page.locator('a[href="/admin"]')).toHaveCount(0)
  await expect(page.getByRole('dialog')).not.toBeVisible()
  if (!compact) {
    // Sur les pages intérieures, le bouton Réserver doit aussi tenir dans le bandeau.
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.evaluate(() => document.fonts.ready)
    await expect.poll(() => header.evaluate(el => el.getBoundingClientRect().height)).toBeLessThan(85)
  }
})

async function checkTimes(form: Locator, days: number) {
  const controls = form.locator('input[type=date], input[type=time]')
  await expect(controls).toHaveCount(1 + 2 * days)
  const layout = await controls.evaluateAll(inputs => {
    const boxes = inputs.map(el => el.getBoundingClientRect())
    return {
      clipped: boxes.some(box => box.left < 0 || box.right > innerWidth || box.height < 44),
      overlap: boxes.some((a, i) => boxes.slice(i + 1).some(b =>
        a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom)),
      cramped: boxes.some((box, i) => i % 2 === 1 && box.top === boxes[i + 1].top && box.width < 180),
    }
  })
  expect(layout).toEqual({ clipped: false, overlap: false, cramped: false })
}

if (process.env.STUDIO_DEMO === '1') {
  test('les sélecteurs natifs restent séparés en création simple, sur sept jours et en modification', async ({ page }) => {
    await page.goto('/reservation?vue=organiser')
    const agenda = page.locator('[data-agenda]')
    await agenda.getByRole('button', { name: 'Créer un atelier' }).click()
    const create = agenda.locator('#nouvelle')
    await checkTimes(create, 1)
    await create.getByRole('button', { name: 'Plusieurs jours' }).click()
    await create.getByRole('button', { name: 'Toute la semaine' }).click()
    await checkTimes(create, 7)
    await agenda.getByRole('button', { name: 'Mes ateliers', exact: true }).click()
    const series = agenda.locator('[data-series]').first()
    await series.locator('[data-series-toggle]').click()
    await series.getByRole('button', { name: 'Modifier l’horaire' }).click()
    await checkTimes(series, 1)
  })
}
