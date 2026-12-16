import { expect, test, type Locator } from '@playwright/test'
import { booking } from '../data/booking'
import { installBookingWidgetMock } from './fixtures/booking-widget'

async function surface(control: Locator) {
  return control.evaluate(element => {
    const style = getComputedStyle(element)
    return {
      colour: style.color, fill: style.backgroundImage, base: style.backgroundColor,
      shadow: style.boxShadow, weight: style.fontWeight, radius: style.borderRadius,
      underline: style.textDecorationLine, border: style.borderWidth,
    }
  })
}

test.beforeEach(async ({ page }) => { await installBookingWidgetMock(page) })

test('les boutons des pages et des menus partagent le relief de Voir les séances', async ({ page }) => {
  await page.goto('/')
  const reference = await surface(page.locator('main a[href="#programme"]'))
  expect(reference.shadow).toContain('inset')
  expect(reference.fill).toContain('linear-gradient')
  expect(reference.colour).toBe('rgb(32, 77, 64)')
  expect(reference.underline).toBe('none')

  async function checkButtons(controls: Locator) {
    await expect(controls.first()).toBeVisible()
    for (const control of await controls.all()) {
      expect(await surface(control), await control.innerText()).toEqual(reference)
      const bounds = await control.boundingBox()
      expect(bounds?.height).toBeGreaterThanOrEqual(44)
      expect(bounds?.width).toBeGreaterThanOrEqual(44)
    }
  }

  const menu = page.getByRole('button', { name: 'Menu', exact: true })
  if (await menu.isVisible()) {
    await checkButtons(menu)
    await menu.click()
    const dialog = page.getByRole('dialog')
    await checkButtons(dialog.getByRole('button'))
    await checkButtons(dialog.getByRole('link', { name: 'Réserver' }))
    await page.keyboard.press('Escape')
    await page.keyboard.press('Tab')
  } else {
    await checkButtons(page.locator('body > header nav:visible a:last-child'))
  }
  await checkButtons(page.locator('main button, #cours, #blog, #mission a, #questions a'))
  const main = page.getByRole('main')
  const pages = {
    '/cours': /Découvrir ce cours/,
    '/blog': /Lire l’article/,
    '/localisation': /Préparer mon itinéraire|Réserver mon atelier/,
    '/notre-mission': /Choisir un atelier et réserver/,
    '/page-inconnue': /Consulter les ateliers|Nous contacter par e-mail/,
  }
  for (const [path, name] of Object.entries(pages)) {
    await page.goto(path)
    await checkButtons(main.getByRole('link', { name: 'Retour à l’accueil' }))
    await checkButtons(main.getByRole('link', { name }))
  }
  await page.route(booking.scriptUrl, route => route.abort(), { times: 1 })
  await page.goto('/reservation')
  await expect(main.getByRole('alert')).toContainText('indisponible')
  await checkButtons(main.getByRole('button', { name: 'Réessayer' }))
  await checkButtons(main.getByRole('link', { name: booking.fallbackLabel }))
  await checkButtons(main.getByRole('link', { name: /Poser une question/ }))
})

test('les boutons se placent en colonne sur téléphone et les libellés restent entiers', async ({ page }) => {
  await page.goto('/')
  const actions = page.locator('section').filter({ has: page.locator('h1') }).locator('a')
  const first = await actions.first().boundingBox()
  const second = await actions.last().boundingBox()
  if (!first || !second) throw Error('Actions principales introuvables')
  expect(first.width).toBeCloseTo(second.width, 0)
  if (page.viewportSize()!.width <= 440) {
    expect(second.y).toBeGreaterThan(first.y + first.height)
  } else {
    expect(second.x).toBeGreaterThan(first.x + first.width)
  }

  await page.setViewportSize({ width: 320, height: 740 })
  await page.goto('/localisation')
  await page.addStyleTag({ content: 'html { font-size: 200% !important }' })
  await page.evaluate(() => document.fonts.ready)
  const directions = page.getByRole('link', { name: /Préparer mon itinéraire/ })
  await directions.focus()
  await expect(directions).toHaveCSS('outline-style', 'solid')
  expect(await directions.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})
