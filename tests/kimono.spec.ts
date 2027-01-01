import { test, expect } from '@playwright/test'

const magazine = '/ateliers/prives/kimono'
const sommaire = '/ateliers/prives#titre-projets'

test.describe('La veste kimono', () => {
  test.use({ hasTouch: true })

  test('les sept vues gardent leur format et le magazine ne contient aucune vidéo', async ({ page }) => {
    await page.goto(magazine)
    await expect(page.locator('main video, main iframe')).toHaveCount(0)
    const images = page.locator('main article img')
    await expect(images).toHaveCount(7)
    for (const image of await images.all()) {
      await image.scrollIntoViewIfNeeded()
      expect(await image.evaluate(async node => {
        const img = node as HTMLImageElement
        await img.decode()
        return img.naturalWidth === Number(img.getAttribute('width')) &&
          img.naturalHeight === Number(img.getAttribute('height'))
      })).toBe(true)
      await expect(image).toBeVisible()
      await expect(image).toHaveAttribute('alt', /\S/)
      await expect(image).toHaveCSS('object-fit', 'contain')
    }
    const pieces = page.locator('[data-cover] img, [data-look] img')
    await expect(pieces).toHaveCount(5)
    expect(await pieces.evaluateAll(nodes => nodes.every(node => {
      const { left, right } = node.getBoundingClientRect()
      return left >= -1 && right <= innerWidth + 1
    }))).toBe(true)
  })

  test('du projet à la loupe puis au sommaire, sans ouvrir de réservation', async ({ page }) => {
    await page.goto(sommaire)
    const link = page.getByRole('link', { name: 'Feuilleter le magazine' })
    await expect(link).toBeVisible()
    await page.getByRole('radio', { name: 'Corset' }).tap()
    await expect(link).toHaveCount(0)
    await page.getByRole('radio', { name: 'Kimono' }).tap()
    await link.tap()
    await expect(page).toHaveURL(new RegExp(magazine + '$'))
    await expect(page.locator('h1')).toBeInViewport({ ratio: 1 })
    await expect(page.locator('main a[href*="reservation"], main form')).toHaveCount(0)
    await expect(page.getByText('Atelier privé à venir')).toBeVisible()
    await page.locator('main a[href="#details"]').tap()
    const loupe = page.getByRole('checkbox', { name: /Agrandir le motif/ })
    const photo = page.locator('#details img')
    const width = await photo.evaluate(image => image.getBoundingClientRect().width)
    await loupe.tap()
    await expect(loupe).toBeChecked()
    await expect.poll(() => photo.evaluate(image => image.getBoundingClientRect().width)).toBeGreaterThan(width * 1.8)
    await loupe.press('Space')
    await expect(loupe).not.toBeChecked()
    await page.getByRole('link', { name: /Revoir les projets/ }).tap()
    await expect(page).toHaveURL(new RegExp(sommaire + '$'))
    await expect(page.locator('#titre-projets')).toBeInViewport()
  })

  test('cinq coupes dans le même atelier, consultation en grand et retour à la photo', async ({ page }) => {
    await page.goto(magazine)
    const spread = page.getByRole('region', { name: /Un atelier, cinq coupes/ })
    const photos = spread.getByRole('button', { name: /Agrandir/ })
    await expect(photos).toHaveCount(4)
    await photos.first().tap()
    const viewer = page.getByRole('dialog', { name: /Les coupes/ })
    const title = viewer.getByRole('heading')
    await expect(title).toHaveText('Le kimono long')
    for (const control of await viewer.locator('button, img').all()) {
      await expect(control).toBeInViewport({ ratio: 1 })
    }
    expect(await viewer.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true)
    await viewer.getByRole('button', { name: 'Coupe précédente' }).tap()
    await expect(title).toHaveText('La veste nouée')
    await page.keyboard.press('ArrowLeft')
    await expect(title).toHaveText('La robe drapée')
    await viewer.getByRole('button', { name: 'Coupe suivante' }).tap()
    await expect(title).toHaveText('La veste nouée')
    await page.keyboard.press('Escape')
    await expect(viewer).not.toBeVisible()
    await expect(photos.first()).toBeFocused()
    await photos.nth(1).tap()
    await expect(title).toHaveText('La veste droite')
    await page.keyboard.press('ArrowRight')
    await expect(title).toHaveText('Le manteau')
    await viewer.getByRole('button', { name: 'Fermer la photo' }).tap()
    await expect(photos.nth(1)).toBeFocused()
  })

  test('les plans se déplacent séparément et la réduction des animations les immobilise', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.goto(magazine)
    const position = () => page.evaluate(() => {
      const top = (sel: string) => document.querySelector(sel)!.getBoundingClientRect().top
      return top('[data-model]') - top('[data-type]')
    })
    await page.evaluate(() => document.fonts.ready)
    const start = await position()
    await page.evaluate(() => window.scrollTo({ top: innerHeight * .4, behavior: 'instant' }))
    await expect.poll(position).toBeLessThan(start - 45)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await expect.poll(position).toBeCloseTo(start, 0)
    await expect(page.locator('[data-outline] path[style*="stroke-dashoffset"]')).toHaveCount(0)
  })

  test('le magazine reste lisible et le grossissement fonctionne sans JavaScript', async ({ browser, baseURL }) => {
    const page = await browser.newPage({ baseURL, javaScriptEnabled: false })
    try {
      await page.goto(magazine)
      await page.evaluate(() => document.fonts.ready)
      for (const [width, height] of [[320, 568], [390, 844], [768, 1024], [1440, 900]]) {
        await page.setViewportSize({ width, height })
        expect(await page.evaluate(() => {
          const title = document.querySelector('main h1')!
          const header = document.querySelector('body > header')!
          return title.scrollWidth <= title.clientWidth + 1 &&
            title.getBoundingClientRect().top >= header.getBoundingClientRect().bottom &&
            document.documentElement.scrollWidth <= innerWidth
        }), String(width)).toBe(true)
      }
      const loupe = page.getByRole('checkbox')
      await loupe.check()
      await expect(loupe).toBeChecked()
      await page.getByRole('link', { name: /Revoir les projets/ }).click()
      await expect(page.locator('#titre-projets')).toBeInViewport()
    } finally { await page.close() }
  })
})
