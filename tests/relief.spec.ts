import { test, expect, type Locator } from '@playwright/test'

test.use({ hasTouch: true, reducedMotion: 'no-preference', viewport: { width: 390, height: 780 } })

async function pose(image: Locator) {
  return image.evaluate(node => {
    const { transform, filter } = getComputedStyle(node)
    return { transform, filter, relief: transform !== 'none' && !new DOMMatrix(transform).is2D }
  })
}

test('les vêtements prennent du relief au défilement sans déplacer les liens', async ({ page }) => {
  await page.goto('/ateliers/prives')
  await page.evaluate(() => document.fonts.ready)
  const cadres = page.locator('[data-silhouette]')
  const veste = cadres.first().locator('img')
  const cible = page.locator('a[href="/ateliers/prives/kimono"]')
  const ancrage = () => cible.evaluate(link => link.getBoundingClientRect().top + scrollY)
  await expect.poll(async () => (await pose(veste)).relief).toBe(true)
  const debut = await pose(veste)
  const origine = await ancrage()
  await page.evaluate(() => scrollTo({ top: 180, behavior: 'instant' }))
  await expect.poll(async () => (await pose(veste)).transform).not.toBe(debut.transform)
  expect((await pose(veste)).filter).not.toBe(debut.filter)
  expect(await ancrage()).toBeCloseTo(origine, 0)
  const robes = cadres.last().locator('img')
  await robes.first().scrollIntoViewIfNeeded()
  const [rose, bleue] = await Promise.all([pose(robes.first()), pose(robes.last())])
  expect(rose.relief && bleue.relief).toBe(true)
  expect(rose.transform).not.toBe(bleue.transform)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }))
  await expect.poll(() => pose(veste)).toEqual(debut)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const image of await cadres.locator('img').all()) await expect(image).toHaveCSS('transform', 'none')
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await expect.poll(() => pose(veste)).toEqual(debut)
  await veste.tap()
  await expect(page).toHaveURL(/\/ateliers\/prives\/kimono$/)
})

test('le vêtement et son ombre se détachent de la couverture, la vue agrandie reste fixe', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/ateliers/prives/kimono')
  await page.evaluate(() => document.fonts.ready)
  const modele = page.locator('[data-model]')
  const image = modele.locator('img')
  const ombre = (await pose(image)).filter
  let precedente = ombre
  for (const top of [20, 230, 460]) {
    await page.evaluate(top => scrollTo({ top, behavior: 'instant' }), top)
    await expect.poll(async () => (await pose(image)).filter).not.toBe(precedente)
    precedente = (await pose(image)).filter
    expect((await pose(modele)).relief).toBe(true)
    expect(await image.evaluate(node => {
      const { left, right } = node.getBoundingClientRect()
      return left >= 0 && right <= innerWidth
    })).toBe(true)
  }
  const cadre = page.locator('[data-look]').first()
  await cadre.scrollIntoViewIfNeeded()
  await expect.poll(async () => (await pose(cadre.locator('img'))).relief).toBe(true)
  await cadre.getByRole('button').tap()
  await expect(page.getByRole('dialog').locator('img')).toHaveCSS('transform', 'none')
  await page.keyboard.press('Escape')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(modele).toHaveCSS('transform', 'none')
  await expect(cadre.locator('img')).toHaveCSS('transform', 'none')
  await expect(image).toHaveCSS('filter', ombre)
})
