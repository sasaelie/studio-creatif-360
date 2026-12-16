import { expect, test } from '@playwright/test'
import { installBookingWidgetMock } from './fixtures/booking-widget'

const preview = '/essai-tissu'
const paths = ['/reservation', '/cours/machine', '/blog/chouchou', '/cours/tissu', '/blog/materiel']

test.beforeEach(async ({ page }) => {
  await installBookingWidgetMock(page)
  await page.goto(preview)
})

test('l’aperçu conserve les cinq destinations, les tarifs et les deux actions, sans rendu 3D', async ({ page }) => {
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', /noindex/)
  await expect(page.locator('main canvas')).toHaveCount(0)
  await expect(page.locator('main dl')).toContainText(/20\s*€[\s\S]*30\s*€/)
  await expect(page.locator('main a[href="#programme"]')).toBeInViewport()
  await expect(page.locator('main').getByRole('link', { name: /Poser une question/i }).first()).toBeInViewport()
  const cards = page.locator('#fiches-atelier a')
  await expect(cards).toHaveCount(paths.length)
  for (let i = 0; i < paths.length; i++) {
    const path = paths[i]
    await expect(cards.nth(i)).toHaveAttribute('href', path)
    await expect(cards.nth(i)).toHaveAccessibleName(/\S/)
    await expect(cards.nth(i).locator('img')).toHaveAttribute('alt', /\S/)
    expect((await page.request.get(path, { maxRedirects: 0 })).status()).toBe(200)
  }
  expect(await page.evaluate(() => performance.getEntriesByType('resource')
    .some(entry => entry.name.includes('table-atelier.webp')))).toBe(false)
})

test('la dernière fiche se centre et la flèche s’arrête au bord', async ({ page }) => {
  const next = page.getByRole('button', { name: 'Fiche suivante' })
  const track = page.locator('#fiches-atelier')
  for (const path of paths.slice(3)) {
    await next.click()
    await expect(track.locator('[data-emphasis="active"] a')).toHaveAttribute('href', path)
  }
  await expect(next).toBeDisabled()
  await expect.poll(() => track.evaluate(el => Math.abs(el.scrollWidth - el.clientWidth - el.scrollLeft))).toBeLessThan(2)
  await track.getByRole('link').last().click()
  await expect(page).toHaveURL(/\/blog\/materiel$/)
})

test('le bord visible du coupon voisin ouvre directement sa propre page', async ({ page }) => {
  const rail = page.locator('#fiches-atelier')
  await rail.evaluate(node => node.scrollIntoView({ block: 'center', behavior: 'instant' }))
  const card = rail.locator('a[href="/cours/tissu"] img')
  const box = await card.boundingBox()
  if (!box) throw new Error('Visuel du cours de tissu introuvable')
  await page.mouse.click(box.x + 20, box.y + box.height / 2)
  await expect(page).toHaveURL(/\/cours\/tissu$/)
})
