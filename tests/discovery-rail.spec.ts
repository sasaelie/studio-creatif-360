import { test, expect, type Locator, type Page } from '@playwright/test'
import { installBookingWidgetMock } from './fixtures/booking-widget'

function imageFrame(card: Locator) {
  return card.locator('a > div').first()
}

function scale(frame: Locator) {
  return frame.evaluate(element => {
    const transform = getComputedStyle(element).transform
    return transform === 'none' ? 1 : new DOMMatrixReadOnly(transform).a
  })
}

async function swipeLeft(page: Page, track: Locator) {
  await track.scrollIntoViewIfNeeded()
  const box = await track.boundingBox()
  if (!box) throw new Error('Bandeau invisible avant le balayage tactile.')

  const x = box.x + box.width * .82
  const y = box.y + box.height * .45
  const client = await page.context().newCDPSession(page)
  try {
    // Des événements d’entrée natifs laissent Chromium gérer le défilement et l’accrochage des fiches.
    await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
    for (let step = 1; step <= 8; step++) {
      await client.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [{ x: x - box.width * .68 * step / 8, y }],
      })
      await page.evaluate(() => new Promise(requestAnimationFrame))
    }
    await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  } finally {
    await client.detach()
  }
}

test.beforeEach(async ({ page }) => {
  await installBookingWidgetMock(page)
  await page.goto('/')
})

test('le titre et les fiches restent sobres et la matière est partagée', async ({ page }) => {
  await expect(page.locator('h1 svg')).toHaveCount(0)
  const rail = page.locator('#fiches-atelier')
  const active = rail.locator('[data-emphasis="active"]')
  await expect(active).toContainText('Le blog')
  await expect(active).not.toContainText(/\d+\s*\/\s*\d+/)
  await expect(rail.locator('canvas')).toHaveCount(0)
  await expect(rail.locator('a')).toHaveCount(5)
  await expect.poll(() => page.evaluate(() => performance.getEntriesByType('resource')
    .filter(resource => resource.name.endsWith('/satin-atelier.webp')).length)).toBe(1)
  const texture = await page.request.get('/satin-atelier.webp')
  expect(texture.ok()).toBe(true)
  expect(texture.headers()['content-type']).toContain('image/webp')
  expect((await texture.body()).length).toBeLessThan(4096)
  for (const card of await rail.getByRole('listitem').all()) {
    await expect(imageFrame(card)).toHaveCSS('box-shadow', 'none')
    await expect(card.locator('img')).toHaveCSS('box-shadow', 'none')
    await expect(card.locator('img')).toHaveCSS('border-top-width', '0px')
  }
})

test('les cinq coupons sont alignés, arrondis et séparés, sans table ni chevauchement', async ({ page }) => {
  const rail = page.locator('#fiches-atelier')
  await expect(rail).not.toHaveAttribute('data-initial', '')
  const cards = await rail.locator('a > div').evaluateAll(elements => elements.map(frame => {
    const rect = frame.getBoundingClientRect()
    const style = getComputedStyle(frame)
    const image = frame.querySelector('img')!
    return {
      left: rect.left, right: rect.right, width: rect.width, y: rect.y, bottom: rect.bottom,
      ratio: rect.width / rect.height, original: Number(image.getAttribute('width')) / Number(image.getAttribute('height')),
      radius: parseFloat(style.borderTopLeftRadius), clip: style.overflow,
      angle: new DOMMatrixReadOnly(style.transform === 'none' ? undefined : style.transform).b,
    }
  }))
  expect(cards).toHaveLength(5)
  const surface = await rail.boundingBox()
  const next = await page.getByRole('button', { name: 'Fiche suivante' }).boundingBox()
  if (!surface || !next) throw new Error('Carrousel ou commande invisible')
  for (let i = 0; i < cards.length; i++) {
    const card = cards[i]
    expect(card.radius).toBeGreaterThanOrEqual(16)
    expect(card.clip).toBe('hidden')
    expect(card.angle).toBe(0)
    expect(card.y).toBeCloseTo(cards[2].y, 1)
    expect(card.ratio).toBeCloseTo(card.original, 2)
    expect(card.bottom).toBeLessThan(next.y)
    if (i > 0) expect(card.left - cards[i - 1].right).toBeGreaterThan(6)
  }
  expect(cards[1].right).toBeGreaterThan(surface.x + 30)
  expect(cards[3].left).toBeLessThan(surface.x + surface.width - 30)
  expect(Math.abs(cards[2].left + cards[2].width / 2 - surface.x - surface.width / 2)).toBeLessThan(1)
  expect(await page.evaluate(() => performance.getEntriesByType('resource')
    .some(resource => resource.name.includes('table-atelier.webp')))).toBe(false)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width)
})

test('le carrousel place les flèches sous le titre à 200 % sur petit écran', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 })
  await page.addStyleTag({ content: 'html { font-size: 200% !important; }' })
  await page.evaluate(() => document.fonts.ready)
  const title = await page.locator('#fiches-atelier').getByText('Coudre un chouchou').boundingBox()
  const next = await page.getByRole('button', { name: 'Fiche suivante' }).boundingBox()
  if (!title || !next) throw new Error('Titre ou commande introuvable en texte agrandi.')
  expect(title.width).toBeGreaterThanOrEqual(280)
  expect(title.y + title.height).toBeLessThanOrEqual(next.y)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
})

test('le survol met en relief une seule fiche et un clic ouvre sa page', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  const track = page.getByRole('list', { name: 'Fiches de l’atelier' })
  const course = track.getByRole('listitem').filter({ has: page.locator('a[href="/cours/tissu"]') })
  await page.getByRole('button', { name: 'Fiche suivante' }).click()
  await expect(course).toHaveAttribute('data-emphasis', 'active')
  await course.locator('a').hover()
  await expect(course).toHaveAttribute('data-emphasis', 'active')
  await expect(track.locator('li[data-emphasis="active"]')).toHaveCount(1)
  await expect.poll(() => scale(imageFrame(course))).toBeGreaterThan(1.01)
  const neighbour = track.locator('li[data-emphasis="quiet"]').first()
  await expect(neighbour.locator('img')).not.toHaveCSS('filter', 'none')
  await expect(imageFrame(course)).toHaveCSS('box-shadow', 'none')
  await course.locator('a').click()
  await expect(page).toHaveURL(/\/cours\/tissu$/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Choisir son tissu')
})

test('le clavier déplace le focus et garde une indication visuelle en mouvement réduit', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const track = page.getByRole('list', { name: 'Fiches de l’atelier' })
  await track.focus()
  await page.keyboard.press('Tab')
  const first = track.getByRole('listitem').first()
  await expect(first.getByRole('link')).toBeFocused()
  await page.keyboard.press('ArrowRight')
  const next = track.getByRole('listitem').nth(1)
  await expect(next.getByRole('link')).toBeFocused()
  await expect(next).toHaveAttribute('data-emphasis', 'active')
  await expect(track.locator('li[data-emphasis="active"]')).toHaveCount(1)
  const frame = imageFrame(next)
  await expect(frame).toHaveCSS('transform', 'none')
  await expect(frame).toHaveCSS('transition-duration', '0s')
  await expect(frame).toHaveCSS('box-shadow', 'none')
  await expect(frame).toHaveCSS('outline-style', 'solid')
  expect(await frame.evaluate(el => getComputedStyle(el, '::before').transitionDuration)).toBe('0s')
  await expect(first).toHaveAttribute('data-emphasis', 'quiet')
  await expect(first.locator('img')).not.toHaveCSS('filter', 'none')
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowRight')
  await expect(track.locator('a[href="/cours/tissu"]')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/cours\/tissu$/)
})

test.describe('sur un téléphone tactile', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

  test('le balayage met en avant une nouvelle fiche lisible et son premier toucher ouvre le lien', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    const track = page.getByRole('list', { name: 'Fiches de l’atelier' })
    const first = track.getByRole('listitem').filter({ has: page.locator('a[href="/blog/chouchou"]') })
    await expect(first).toHaveAttribute('data-emphasis', 'active')
    const start = await track.evaluate(element => element.scrollLeft)
    await swipeLeft(page, track)
    await expect.poll(() => track.evaluate(element => element.scrollLeft)).toBeGreaterThan(start)
    await expect(first).toHaveAttribute('data-emphasis', 'quiet')
    const active = track.locator('li[data-emphasis="active"]')
    await expect(active).toHaveCount(1)
    // L’état actif doit correspondre à la carte affichée après l’accrochage natif.
    await expect.poll(() => active.evaluate(element => {
      const bounds = element.getBoundingClientRect()
      return bounds.left <= innerWidth / 2 && bounds.right >= innerWidth / 2
    })).toBe(true)
    await expect.poll(() => scale(imageFrame(active))).toBeGreaterThan(1.01)
    await expect(page).toHaveURL(/\/$/)
    const href = await active.getByRole('link').getAttribute('href')
    if (!href) throw new Error('La fiche active ne possède pas de destination.')
    await track.locator(`a[href="${href}"]`).tap()
    await expect.poll(() => new URL(page.url()).pathname).toBe(href)
  })
})
