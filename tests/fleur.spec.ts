import { expect, test, type Page } from '@playwright/test'

async function position(page: Page) {
  return page.locator('[data-fleur]').evaluate(fleur => {
    const r = fleur.getBoundingClientRect()
    return { x: r.x + r.width / 2, y: r.y + r.height / 2, scroll: scrollY }
  })
}

test('la fleur se soulève et se pose au-dessus de la machine sans suivre le récit', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')
  await page.evaluate(() => document.fonts.ready)
  const flower = page.locator('[data-fleur]')
  await expect(flower).toBeVisible({ timeout: 12000 })
  await expect(flower).toHaveCSS('pointer-events', 'none')
  const start = await position(page)
  const ombre = () => flower.evaluate(el => getComputedStyle(el).filter)
  const initiale = await ombre()
  await page.evaluate(() => scrollTo({ top: 72, behavior: 'instant' }))
  await expect.poll(ombre).not.toBe(initiale)
  await expect.poll(() => flower.evaluate(el => Number(getComputedStyle(el).getPropertyValue('--envol')))).toBeGreaterThan(.28)
  const verifierArret = async (selecteur: string) => {
    await page.locator(selecteur).evaluate(el => el.scrollIntoView({ behavior: 'instant', block: 'center' }))
    await expect.poll(() => flower.evaluate(el => {
      const fleur = el.getBoundingClientRect()
      const carte = document.querySelector('#couture')!.getBoundingClientRect()
      const x = carte.right - (fleur.left + fleur.width / 2)
      const y = fleur.top + fleur.height / 2 - carte.top
      return x >= 7 && x <= 16 && y > 28 && y < 36
    })).toBe(true)
  }
  await verifierArret('#reserver')
  await verifierArret('#dessin [data-scene]')
  await verifierArret('#mission [data-scene]')
  await expect(flower).not.toBeInViewport()
  await page.evaluate(() => window.scrollTo({ top: 0, behavior:'instant' }))
  await expect.poll(async () => {
    const current = await position(page)
    return Math.hypot(current.x - start.x, current.y - start.y)
  }).toBeLessThan(3)
  await page.setViewportSize({ width: 844, height: 390 })
  await verifierArret('#flocage [data-scene]')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(flower).toBeHidden()
  await expect(page.locator('[data-fleur-depart]')).toHaveCSS('opacity', '1')
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await verifierArret('#flocage [data-scene]')
})

test('les trois personnages saluent une fois puis reprennent leur pose', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')
  const salut = page.locator('[data-table] svg[data-pret]')
  await expect(salut).toBeAttached()
  const bras = salut.locator('[data-bras]')
  await expect(bras).toHaveCount(3)
  const gestes = await bras.evaluateAll(elements => elements.map(el => {
    const geste = el.getAnimations()[0]
    return [geste.effect!.getTiming().delay, geste.effect!.getTiming().iterations]
  }))
  expect(new Set(gestes.map(g => g[0])).size).toBe(3)
  expect(gestes.every(g => g[1] === 1)).toBe(true)
  await expect.poll(() => salut.locator('[data-salut]').evaluateAll(groupes =>
    groupes.every(g => getComputedStyle(g).opacity === '0' && g.getAnimations().length === 0)
  ), { timeout: 9000 }).toBe(true)
})

test('le dessin est fixe et la navigation est disponible en mouvement réduit', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('[data-fleur]')).toBeHidden()
  await expect(page.locator('[data-fleur-depart]')).toBeVisible()
  await expect(page.locator('[data-salut]').first()).toBeHidden()
  await page.locator('#reserver').click()
  await expect(page).toHaveURL(/\/reservation$/)
  await expect(page.locator('#collectifs [data-seances]')).toHaveCount(1)
})
