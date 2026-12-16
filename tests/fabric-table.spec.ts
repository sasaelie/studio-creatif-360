import { expect, test, type Page } from '@playwright/test'
import { installBookingWidgetMock } from './fixtures/booking-widget'
import { createCloth } from '../components/textile/clothPhysics'

const preview = '/essai-tissu'
const tableName = 'Sur la table de couture'
const destinations = ['/reservation', '/cours/machine', '/blog/chouchou', '/cours/tissu', '/blog/materiel']
const table = (page: Page) => page.getByRole('region', { name: tableName })
const swatch = (page: Page, path = '/blog/chouchou') => table(page).locator(`a[href="${path}"]`)

test.use({ launchOptions: {
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
} })

test('le coin tiré se soulève, le coin opposé résiste, le coupon se repose sur le bois', () => {
  const { points, advance } = createCloth()
  for (let i = 0; i < 80; i++) advance(null, 0)
  const rest = points.slice()
  for (let i = 0; i < 28; i++) advance({ kind: 'drag', x: .48, y: -.59, dx: -.29, dy: .13 }, 0)
  const far = Math.abs(points[0] - rest[0])
  const near = Math.abs(points[points.length - 3] - rest[rest.length - 3])
  expect(near).toBeGreaterThan(.13)
  expect(far).toBeLessThan(near / 2)
  expect(points[points.length - 1]).toBeGreaterThan(.06)
  for (let i = 0; i < 75; i++) advance(null, 0)
  expect(points.every((n, i) => Number.isFinite(n) && Math.abs(n - rest[i]) < .001)).toBe(true)
})

test.beforeEach(async ({ page }) => {
  await installBookingWidgetMock(page)
})

test('sans animation les cinq liens, les prix et les deux actions restent accessibles', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(preview)
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', /noindex/)
  await expect(page.locator('#fiches-atelier')).toHaveCount(0)
  await expect(page.getByRole('main').locator('dl')).toContainText(/20\s*€[\s\S]*30\s*€/)
  await expect(page.locator('main a[href="#programme"]')).toBeInViewport()
  await expect(page.locator('main').getByRole('link', { name: /Poser une question/i }).first()).toBeInViewport()
  await expect(table(page).locator('a[data-piece]')).toHaveCount(destinations.length)
  await expect(table(page)).not.toContainText('Tirez dessus', { useInnerText: true })
  for (const path of destinations) {
    const piece = swatch(page, path)
    await expect(piece).toHaveAccessibleName(/\S/)
    await expect(piece.locator('img')).toHaveAttribute('alt', /\S/)
    await expect(piece.locator('img')).toBeVisible()
    await piece.focus()
    await expect(table(page).locator('p')).toContainText((await piece.getAttribute('aria-label'))!)
    expect((await page.request.get(path, { maxRedirects: 0 })).status()).toBe(200)
  }
  await expect(table(page).locator('canvas')).toBeHidden()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width)
  await swatch(page).focus()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/blog\/chouchou$/)
})

test('sans WebGL les cinq fiches restent visibles et accessibles', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext
    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
      value(this: HTMLCanvasElement, type: string, ...args: unknown[]) {
        return type === 'webgl2' ? null : Reflect.apply(original, this, [type, ...args])
      },
    })
  })
  const fallback = page.waitForEvent('console', message => message.text().includes('WebGL2 indisponible'))
  await page.goto(preview)
  await swatch(page).scrollIntoViewIfNeeded()
  await fallback
  await expect(table(page).locator('canvas')).toBeHidden()
  await expect(table(page).locator('a[data-piece] img:visible')).toHaveCount(5)
  await swatch(page).click()
  await expect(page).toHaveURL(/\/blog\/chouchou$/)
})

test.describe('tissu dynamique', () => {
  test.use({ reducedMotion: 'no-preference', hasTouch: true })

  test('un seul rendu pour cinq tissus que l’on peut saisir séparément', async ({ page }) => {
    await page.goto(preview)
    await swatch(page).scrollIntoViewIfNeeded()
    await expect(table(page)).toHaveAttribute('data-cloth', 'ready', { timeout: 16000 })
    await expect(table(page).locator('canvas')).toHaveCount(1)
    for (const path of destinations) {
      const piece = swatch(page, path)
      await piece.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
      const box = await piece.boundingBox()
      if (!box) throw new Error('Coupon invisible ' + path)
      const x = box.x + box.width / 2, y = box.y + box.height / 2
      await page.mouse.move(x, y)
      await page.mouse.down()
      await expect(table(page).locator('[data-grab]')).toHaveAttribute('href', path)
      await page.mouse.move(x + 45, y + 10)
      await expect(table(page)).toHaveAttribute('data-cloth', 'drag')
      await expect(table(page).locator('p')).toContainText((await piece.getAttribute('aria-label'))!)
      await page.mouse.up()
      await expect(table(page).locator('[data-grab]')).toHaveCount(0)
      await expect(page).toHaveURL(/\/essai-tissu$/)
    }
  })

  test('la souris peut tirer un coin et le réglage de mouvement réduit agit sur place', async ({ page }) => {
    await page.goto(preview)
    const link = swatch(page)
    await link.scrollIntoViewIfNeeded()
    await expect(table(page)).toHaveAttribute('data-cloth', 'ready', { timeout: 16000 })
    const box = await link.boundingBox()
    if (!box) throw new Error('Coupon invisible')
    await page.mouse.move(box.x + box.width - 22, box.y + box.height - 30)
    await expect(table(page)).toHaveAttribute('data-cloth', 'hover')
    await page.mouse.down()
    await page.mouse.move(box.x + 55, box.y + 75, { steps: 4 })
    await expect(table(page)).toHaveAttribute('data-cloth', 'drag')
    await page.mouse.up()
    await expect(table(page)).toHaveAttribute('data-cloth', 'ready')
    await expect(page).toHaveURL(/\/essai-tissu$/)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await expect(table(page).locator('canvas')).toBeHidden()
    await expect(link.locator('img')).toBeVisible()
  })

  test('le tissu imprimé réagit au glissement, puis un appui ouvre le projet', async ({ page }) => {
    await page.goto(preview)
    const link = swatch(page)
    await link.scrollIntoViewIfNeeded()
    await expect(table(page)).toHaveAttribute('data-cloth', 'ready', { timeout: 16000 })
    const bounds = await link.boundingBox()
    if (!bounds) throw new Error('Coupon invisible')
    // Un canevas noir peut avoir la bonne taille et recevoir les gestes.
    const picture = await link.screenshot()
    const colors = await page.evaluate(async url => {
      const image = new Image()
      image.src = url
      await image.decode()
      const canvas = document.createElement('canvas')
      const ctx = canvas.getContext('2d')!
      ctx.drawImage(image, 0, 0, 60, 75)
      const pixels = ctx.getImageData(0, 0, 60, 75).data
      let red = 0
      for (let i = 0; i < pixels.length; i += 4) {
        if (pixels[i] > 105 && pixels[i] > 2 * pixels[i + 1]) red++
      }
      return red
    }, 'data:image/png;base64,' + picture.toString('base64'))
    expect(colors).toBeGreaterThan(80)

    const x = bounds.x + bounds.width * .74, y = bounds.y + bounds.height * .6
    const input = await page.context().newCDPSession(page)
    try {
      await input.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
      await expect(table(page)).toHaveAttribute('data-cloth', 'press')
      for (let i = 1; i <= 5; i++) {
        await input.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x - i * 14, y }] })
      }
      await expect(table(page)).toHaveAttribute('data-cloth', 'drag')
      await input.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
      await expect(table(page)).toHaveAttribute('data-cloth', 'ready')
      await expect(page).toHaveURL(/\/essai-tissu$/)
    } finally { await input.detach() }
    await link.tap()
    await expect(page).toHaveURL(/\/blog\/chouchou$/)
  })

  test('un geste vertical sur le coupon fait défiler la page et annule la saisie', async ({ page }) => {
    await page.goto(preview)
    const link = swatch(page)
    await link.scrollIntoViewIfNeeded()
    await expect(table(page)).toHaveAttribute('data-cloth', 'ready', { timeout: 16000 })
    const bounds = await link.boundingBox()
    if (!bounds) throw new Error('Coupon invisible')
    const before = await page.evaluate(() => scrollY)
    const x = bounds.x + bounds.width / 2, y = bounds.y + bounds.height * .65
    const input = await page.context().newCDPSession(page)
    try {
      await input.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
      for (let i = 1; i <= 6; i++) {
        await input.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y - 20 * i }] })
      }
      await input.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
      await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(before + 20)
      await expect(table(page)).toHaveAttribute('data-cloth', 'ready')
      await expect(page).toHaveURL(/\/essai-tissu$/)
    } finally { await input.detach() }
  })
})
