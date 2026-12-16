import { expect, test, type Page } from '@playwright/test'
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
  await expect(page.locator('#mission figure')).toHaveCount(0)
  await expect(page.locator('[data-parallax="story"]')).not.toHaveCSS('translate', 'none')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(page.locator('h1 em')).toHaveCSS('animation-name', 'none')
  await expect(page.locator('[data-parallax="coupons"]')).toHaveCSS('translate', 'none')
  await expect(page.locator('[data-parallax="story"]')).toHaveCSS('translate', 'none')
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
    await expect(page.locator('[data-dropping]')).toHaveCount(0)
    await input.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] })
    await expect(picture).not.toHaveAttribute('data-fold', /mesh|css/)
    await expect(page.locator('main canvas')).toHaveCount(0)
    await expect(page).toHaveURL(/\/$/)
    await picture.tap()
    await expect(page).toHaveURL(/\/blog\/chouchou$/)
  } finally { await input.detach() }
})

async function prepareTimedTap(page: Page) {
  const now = Date.now()
  await page.clock.install({ time: new Date(now) })
  await page.goto('/essai-tissu')
  const rail = page.locator('#fiches-atelier[data-silk]')
  const picture = rail.locator('[data-emphasis=active] [data-fabric]')
  await page.evaluate(() => document.fonts.ready)
  await picture.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
  await page.clock.pauseAt(new Date(now + 60000))
  await page.clock.runFor(250)
  const box = await picture.boundingBox()
  if (!box) throw Error('Coupon invisible')
  const tap = () => page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2)
  return { rail, picture, tap }
}

test('la navigation démarre en pleine chute et le coupon reste suspendu si la page tarde', async ({ page }) => {
  const { picture, tap } = await prepareTimedTap(page)
  // Retenir uniquement la navigation différée, même si Next a déjà préchargé la fiche.
  await picture.evaluate(el => {
    const link = el.closest('a')
    if (!link) throw Error('Lien de la fiche introuvable')
    link.addEventListener('click', event => {
      if (event.detail !== 0) return
      event.preventDefault()
      el.setAttribute('data-openings', String(Number(el.getAttribute('data-openings')) + 1))
    }, true)
  })
  await tap()
  await page.clock.runFor(320)
  await expect(picture).toHaveAttribute('data-dropping', '')
  await expect(picture).not.toHaveAttribute('data-openings')
  await page.clock.runFor(60)
  await expect(picture).toHaveAttribute('data-openings', '1')
  await page.clock.runFor(1000)
  await expect(picture).toHaveAttribute('data-openings', '1')
  const progress = await picture.evaluate(el => {
    const gl = el.querySelector('canvas')?.getContext('webgl2')
    const program = gl?.getParameter(gl.CURRENT_PROGRAM)
    if (!gl || !program) throw Error('Maillage du coupon indisponible')
    const fall = gl.getUniformLocation(program, 'fall')
    if (!fall) throw Error('Progression de la chute introuvable')
    return gl.getUniform(program, fall)
  })
  expect(progress).toBeCloseTo(.45, 2)
  await page.clock.resume()
})

test('seul le coupon touché tombe, Échap annule et le clavier ouvre directement la fiche', async ({ page }) => {
  const { rail, picture, tap } = await prepareTimedTap(page)
  const caption = rail.locator('[data-emphasis=active] [data-caption]')
  // La parallaxe translate la rangée entière pendant le défilement vers le coupon.
  const captionOffset = () => caption.evaluate(el => (el as HTMLElement).offsetTop)
  const before = await captionOffset()
  await tap()
  await page.clock.runFor(220)
  await expect(rail.locator('[data-dropping]')).toHaveCount(1)
  await expect(picture).toHaveAttribute('data-dropping', '')
  await expect(page).toHaveURL(/\/essai-tissu$/)
  expect(await captionOffset()).toBe(before)
  await page.keyboard.press('Escape')
  await page.clock.runFor(1100)
  await expect(rail.locator('[data-fold], [data-dropping], canvas')).toHaveCount(0)
  await expect(page).toHaveURL(/\/essai-tissu$/)
  await rail.locator('[data-emphasis=active] a').focus()
  await page.keyboard.press('Enter')
  await expect(rail.locator('[data-dropping]')).toHaveCount(0)
  await page.clock.resume()
  await expect(page).toHaveURL(/\/blog\/chouchou$/)
})

test('un glissement lent ne déclenche pas la fiche une fois le tissu détendu', async ({ page }) => {
  await page.goto('/essai-tissu')
  const picture = page.locator('li[data-emphasis=active] [data-fabric]')
  await picture.hover()
  await page.mouse.down()
  await expect(picture).toHaveAttribute('data-fold', /mesh|css/)
  const box = await picture.boundingBox()
  if (!box) throw Error('Coupon invisible')
  // Déplacement supérieur au seuil d’annulation du clic et inférieur au changement de fiche.
  await page.mouse.move(box.x + box.width * .5 + 24, box.y + box.height * .5)
  await expect(picture).not.toHaveAttribute('data-fold', /mesh|css/)
  await picture.evaluate(el => el.closest('a')?.addEventListener('click', event => {
    el.setAttribute('data-cancelled', String(event.defaultPrevented))
  }, { once: true }))
  await page.mouse.up()
  await expect(picture).toHaveAttribute('data-cancelled', 'true')
  await expect(page.locator('[data-dropping]')).toHaveCount(0)
  await expect(page).toHaveURL(/\/essai-tissu$/)
  await expect(page.locator('#fiches-atelier')).not.toHaveAttribute('data-gliding', '')
  await picture.click()
  await expect(page).toHaveURL(/\/blog\/chouchou$/)
})

test('un geste interrompu au-delà du milieu retrouve le coupon de départ', async ({ page }) => {
  await page.goto('/essai-tissu')
  const rail = page.locator('#fiches-atelier[data-silk]')
  await rail.scrollIntoViewIfNeeded()
  const before = await rail.evaluate(track => track.scrollLeft)
  const box = await rail.locator('li[data-emphasis=active] [data-fabric]').boundingBox()
  if (!box) throw Error('Coupon invisible')
  const input = await page.context().newCDPSession(page)
  const point = (fraction: number) => ({ x: box.x + box.width * fraction, y: box.y + box.height * .5 })
  try {
    await input.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point(.92)] })
    await input.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [point(.12)] })
    await expect.poll(() => rail.evaluate(track => track.scrollLeft)).toBeGreaterThan(before + box.width * .55)
    await expect.poll(() => rail.evaluate(track => {
      const row = track.getBoundingClientRect()
      const label = track.querySelector('[data-emphasis=active] [data-caption]')?.getBoundingClientRect()
      return label ? Math.abs(label.x + label.width / 2 - row.x - row.width / 2) : Infinity
    })).toBeLessThan(1)
    await input.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] })
    await expect.poll(() => rail.evaluate(track => track.scrollLeft)).toBe(before)
    await expect(rail.locator('[data-emphasis="active"] a')).toHaveAttribute('href', '/blog/chouchou')
    await expect(page).toHaveURL(/\/essai-tissu$/)
  } finally { await input.detach() }
})

test('la glisse rejoint la dernière commande et s’interrompt en mouvement réduit', async ({ page }) => {
  await page.goto('/essai-tissu')
  const rail = page.locator('#fiches-atelier[data-silk]')
  await expect(rail).toBeVisible()
  await rail.scrollIntoViewIfNeeded()
  const active = rail.locator('[data-emphasis="active"] a')
  const next = page.getByRole('button', { name: 'Fiche suivante' })
  await next.evaluate(button => {
    if (!(button instanceof HTMLButtonElement)) throw Error('Commande suivante introuvable')
    button.click()
    button.click()
  })
  await expect(rail).not.toHaveAttribute('data-gliding', '')
  await expect(active).toHaveAttribute('href', '/blog/materiel')
  await expect(next).toBeDisabled()
  await expect(rail).toHaveCSS('scroll-snap-type', 'x mandatory')
  await page.getByRole('button', { name: 'Fiche précédente' }).click()
  await expect(rail).toHaveAttribute('data-gliding', '')
  await expect(rail.locator('[data-fabric] > span')).toHaveCount(0)
  await expect(rail).not.toHaveAttribute('data-sheen', /.+/)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(rail).not.toHaveAttribute('data-gliding', '')
  await expect(rail).toHaveCSS('touch-action', 'auto')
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
  const { picture, tap } = await prepareTimedTap(page)
  await fallback
  await tap()
  await expect(picture).toHaveAttribute('data-fold', 'css')
  await expect(picture).toHaveAttribute('data-dropping', '')
  const print = picture.locator(':scope > div')
  await expect(print).toHaveCSS('animation-name', /fabric-fall/)
  await expect(print).toHaveCSS('animation-duration', '0.405s')
  const heightRatio = await print.evaluate(el => {
    el.getAnimations().forEach(animation => animation.finish())
    const frame = el.parentElement
    if (!frame) throw Error('Cadre du coupon introuvable')
    return el.getBoundingClientRect().height / frame.getBoundingClientRect().height
  })
  expect(heightRatio).toBeGreaterThan(.5)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.clock.resume()
  await expect(page.locator('[data-fold], [data-dropping]')).toHaveCount(0)
  await expect(page).toHaveURL(/\/blog\/chouchou$/)
})

test('les flèches rapides s’additionnent et le glissement reste distinct du clic sans animation', async ({ page }) => {
  await page.goto('/essai-tissu')
  const rail = page.locator('#fiches-atelier[data-silk]')
  await rail.focus()
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowRight')
  await expect(rail.locator('[data-emphasis=active] a')).toHaveAttribute('href', '/blog/materiel')
  await expect(rail).not.toHaveAttribute('data-gliding', '')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const picture = rail.locator('[data-emphasis=active] [data-fabric]')
  await picture.hover()
  const box = await picture.boundingBox()
  if (!box) throw Error('Coupon invisible')
  await picture.evaluate(el => el.closest('a')?.addEventListener('click', event => {
    el.setAttribute('data-cancelled', String(event.defaultPrevented))
  }, { once: true }))
  await page.mouse.down()
  await page.mouse.move(box.x + box.width * .5 + 24, box.y + box.height * .5)
  await page.mouse.up()
  await expect(picture).toHaveAttribute('data-cancelled', 'true')
  await expect(page).toHaveURL(/\/essai-tissu$/)
  await picture.click()
  await expect(page).toHaveURL(/\/blog\/materiel$/)
})
