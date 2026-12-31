import { expect, test, type Page } from '@playwright/test'

async function position(page: Page) {
  return page.locator('[data-fleur]').evaluate(fleur => {
    const r = fleur.getBoundingClientRect()
    return { x: r.x + r.width / 2, y: r.y + r.height / 2, scroll: scrollY }
  })
}

test('la fleur traverse le bento et le récit dans les deux sens sans intercepter les gestes', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')
  await page.evaluate(() => document.fonts.ready)
  const flower = page.locator('[data-fleur]')
  await expect(flower).toBeVisible({ timeout: 12000 })
  await expect(flower).toHaveCSS('pointer-events', 'none')
  const start = await position(page)
  const reach = async (target: string) => {
    await page.locator(target).evaluate(el => {
      const rect = el.getBoundingClientRect()
      window.scrollBy({top: rect.top + (rect.height - innerHeight) / 2, behavior:'instant'})
    })
    await page.waitForTimeout(650) // Inclut le rattrapage de ScrollTrigger après un saut de page.
    await expect(flower).toBeInViewport()
    const current = await position(page)
    expect(current.y + current.scroll).toBeGreaterThan(start.y + 100)
  }
  await reach('#activites')
  await reach('#dessin [data-scene]')
  await reach('#mission [data-scene]')
  await page.evaluate(() => window.scrollTo({ top: 0, behavior:'instant' }))
  await expect.poll(async () => {
    const current = await position(page)
    return Math.hypot(current.x - start.x, current.y - start.y)
  }).toBeLessThan(3)
  await page.setViewportSize({ width: 844, height: 390 })
  await reach('#flocage [data-scene]')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(flower).toBeHidden()
  await expect(page.locator('[data-fleur-depart]')).toHaveCSS('opacity', '1')
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await expect(flower).toBeInViewport()
})

test('le dessin est fixe et la navigation est disponible en mouvement réduit', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('[data-fleur]')).toBeHidden()
  await expect(page.locator('[data-fleur-depart]')).toBeVisible()
  await page.locator('#reserver').click()
  await expect(page).toHaveURL(/\/reservation$/)
  await expect(page.locator('#collectifs [data-seances]')).toHaveCount(1)
})
