import { expect, test } from '@playwright/test'
import { installBookingWidgetMock } from './fixtures/booking-widget'

test.use({ reducedMotion: 'no-preference', hasTouch: true, launchOptions: {
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
} })

test.beforeEach(async ({ page }) => {
  await installBookingWidgetMock(page)
})

test('deux commandes, cinq coupons et des liens de collection sans flèches', async ({ page }) => {
  await page.goto('/essai-tissu')
  const rail = page.getByRole('region', { name: 'Explorer l’atelier' })
  await expect(rail.locator('svg')).toHaveCount(2)
  await expect(rail.getByRole('button')).toHaveCount(2)
  for (const id of ['#cours', '#blog']) {
    await expect(page.locator(id)).toHaveCSS('text-decoration-line', 'none')
    await expect(page.locator(id)).toHaveAttribute('href', '/' + id.slice(1))
  }
  await expect(page.locator('h1 em')).toHaveCSS('animation-name', 'studio-focus')
  // Le HTML est lisible avant que le navigateur ait initialisé la première position du satin.
  const satin = page.locator('[data-parallax="satin"]')
  await expect(satin).not.toHaveCSS('translate', 'none')
  await page.evaluate(() => scrollTo({ top: 210, behavior: 'instant' }))
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(210)
  const depth = async (name: string) => page.locator('[data-parallax="' + name + '"]').evaluate(
    el => parseFloat((el as HTMLElement).style.translate.split(' ')[1]))
  await expect.poll(() => depth('satin')).toBeGreaterThan(1)
  await expect.poll(() => depth('coupons')).toBeGreaterThan(12)
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }))
  await expect.poll(() => depth('satin')).toBe(0)
  await page.locator('#mission').evaluate(el => el.scrollIntoView({ block: 'start', behavior: 'instant' }))
  await expect(page.locator('#titre-mission')).toHaveAttribute('data-arrival', 'title')
  await expect(page.locator('#mission figure')).not.toHaveCSS('rotate', 'none')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(page.locator('h1 em')).toHaveCSS('animation-name', 'none')
  await expect(page.locator('[data-parallax="coupons"]')).toHaveCSS('translate', 'none')
  await expect(page.locator('#mission figure')).toHaveCSS('rotate', 'none')
})

test('le pli réagit au toucher, se défait sur annulation et laisse ouvrir le bon lien', async ({ page }) => {
  await page.goto('/')
  const picture = page.locator('#fiches-atelier [data-emphasis="active"] [data-fabric]')
  await picture.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
  const input = await page.context().newCDPSession(page)
  try {
    const box = await picture.boundingBox()
    if (!box) throw Error('Coupon invisible')
    const point = { x: box.x + box.width * .55, y: box.y + box.height * .44 }
    await input.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] })
    await expect(picture).toHaveAttribute('data-fold', /mesh|css/)
    await expect.poll(() => picture.evaluate(el => Number((el as HTMLElement).style.getPropertyValue('--pressure')))).toBeGreaterThan(.8)
    await input.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] })
    await expect(picture).not.toHaveAttribute('data-fold', /mesh|css/)
    await expect(page.locator('main canvas')).toHaveCount(0)
    await expect(page).toHaveURL(/\/$/)
    await picture.tap()
    await expect(page).toHaveURL(/\/blog\/chouchou$/)
  } finally { await input.detach() }
})

test('un glissement lent ne déclenche pas la fiche une fois le tissu détendu', async ({ page }) => {
  await page.goto('/essai-tissu')
  const picture = page.locator('li[data-emphasis=active] [data-fabric]')
  await picture.hover()
  await page.mouse.down()
  await expect(picture).toHaveAttribute('data-fold', /mesh|css/)
  const box = await picture.boundingBox()
  if (!box) throw Error('Coupon invisible')
  await page.mouse.move(box.x + box.width * .76, box.y + box.height * .5)
  await expect(picture).not.toHaveAttribute('data-fold', /mesh|css/)
  await picture.evaluate(el => el.closest('a')?.addEventListener('click', event => {
    el.setAttribute('data-cancelled', String(event.defaultPrevented))
  }, { once: true }))
  await page.mouse.up()
  await expect(picture).toHaveAttribute('data-cancelled', 'true')
  await expect(page).toHaveURL(/\/essai-tissu$/)
  await picture.click()
  await expect(page).toHaveURL(/\/blog\/chouchou$/)
})

test('même sans WebGL le pli apparaît et le réglage de mouvement réduit le coupe', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext
    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
      value(this: HTMLCanvasElement, type: string, ...args: unknown[]) {
        return type === 'webgl2' ? null : Reflect.apply(original, this, [type, ...args])
      },
    })
  })
  const fallback = page.waitForEvent('console', message => message.text().includes('Pli CSS de secours'))
  await page.goto('/essai-tissu')
  const picture = page.locator('li[data-emphasis=active] [data-fabric]')
  await picture.hover()
  await fallback
  await page.mouse.down()
  await expect(picture).toHaveAttribute('data-fold', 'css')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(picture).not.toHaveAttribute('data-fold', 'css')
  await page.mouse.up()
  await expect(page).toHaveURL(/\/blog\/chouchou$/)
})
