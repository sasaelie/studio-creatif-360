import { expect, test } from '@playwright/test'

test('le dessin accompagne la lecture dans les deux sens et après rotation', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')
  const story = page.locator('#au-fil')
  await expect(story).toHaveAttribute('data-filigrane', '')
  await page.evaluate(() => document.fonts.ready)
  const steps = story.locator('[data-etape]')
  const pictures = story.locator('[data-scene]')
  await expect(steps).toHaveCount(3)
  await expect(pictures).toHaveCount(3)
  for (const index of [0, 1, 2, 1, 0]) {
    await steps.nth(index).evaluate(element => {
      element.scrollIntoView({ behavior: 'instant', block: 'center' })
    })
    await expect.poll(() => pictures.evaluateAll(items =>
      items.map(item => parseFloat(getComputedStyle(item).opacity) > .2)
    )).toEqual([0, 1, 2].map(n => n === index))
    await expect(steps.nth(index).locator('h2')).toBeInViewport()
  }
  await page.setViewportSize({ width: 844, height: 390 })
  await expect(story).not.toHaveAttribute('data-filigrane', '')
  const paragraphs = steps.last().locator('p')
  await expect(paragraphs).toHaveCount(2)
  for (const paragraph of await paragraphs.all()) await expect(paragraph).toBeVisible()
  await page.setViewportSize({ width: 390, height: 844 })
  await expect(story).toHaveAttribute('data-filigrane', '')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(story).not.toHaveAttribute('data-filigrane', '')
  await expect(pictures.first()).toBeHidden()
})

test('les dessins restent dans la page sans mouvement et les séances sont directement accessibles', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('#au-fil')).not.toHaveAttribute('data-filigrane', '')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('une idée fleurit.')
  for (const step of await page.locator('[data-etape]').all()) {
    expect(await step.evaluate(el => getComputedStyle(el, '::before').backgroundImage)).toContain('motifs.webp')
  }
  const main = page.getByRole('main')
  await main.getByRole('link', { name: 'Voir les séances', exact: true }).click()
  await expect(page).toHaveURL(/#programme$/)
  await expect(page.locator('#programme [data-seances]')).toBeVisible()
  await expect(page.locator('#programme h2')).toHaveText('Les séances de couture à Seraing')
  await expect(page.locator('#programme h2')).toBeInViewport()
})

test('les ateliers en projet sont distincts des séances de couture', async ({ page }) => {
  await page.goto('/')
  const story = page.locator('#au-fil')
  const projects = ['Dessin', 'Tufting', 'Flocage']
  for (const name of projects) {
    await expect(story.getByText(name + ' · en projet', { exact: true })).toBeVisible()
  }
  await expect(story.locator('a, button, iframe')).toHaveCount(0)
  await expect(page.locator('#programme h2')).toContainText('couture à Seraing')
  await page.locator('#mission a').click()
  await expect(page).toHaveURL(/\/notre-mission$/)
  for (const name of projects) await expect(page.locator('main')).toContainText(name.toLowerCase())
  await expect(page.locator('main')).toContainText('Les inscriptions à ces ateliers ne sont pas encore ouvertes.')
})
