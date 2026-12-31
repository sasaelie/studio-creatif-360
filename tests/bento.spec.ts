import { expect, test } from '@playwright/test'

test('les quatre illustrations actives jouent à l’entrée, au retour et se figent en mouvement réduit', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')
  const bento = page.locator('#activites')
  const cards = bento.locator('[data-bento]')
  await expect(cards).toHaveCount(5)
  await expect(bento.locator('canvas, iframe, audio')).toHaveCount(0)
  await expect(bento.getByRole('button')).toHaveCount(1)
  await page.evaluate(() => document.fonts.ready)
  const leave = async () => {
    await page.locator('#flocage').evaluate(el => el.scrollIntoView({ behavior: 'instant', block: 'center' }))
    await expect(bento).not.toBeInViewport()
    await expect(bento.locator('[data-playing]')).toHaveCount(0)
  }
  const enter = () => bento.evaluate(el => el.scrollIntoView({ behavior: 'instant', block: 'center' }))
  // Sur téléphone, la machine peut déjà avoir cousu la pochette pendant le chargement des polices.
  await leave()
  await enter()
  const illustrations = ['[data-needle]', '[data-calendrier]', '[data-carnet]', '[data-ordinateur]']
  await Promise.all([
    ...illustrations.map(selector => expect.poll(() => bento.locator(selector).evaluate(el =>
      el.getAnimations({ subtree: true }).some(a => a instanceof CSSAnimation)
    ), { message: selector, intervals: [100, 200, 300], timeout: 8000 }).toBe(true)),
    expect.poll(() => cards.first().evaluate(el => getComputedStyle(el.firstElementChild!).transform)).toMatch(/matrix3d/),
    expect(bento.locator('[data-pouch]')).toHaveCSS('opacity', '1'),
  ])
  await leave()
  await enter()
  await expect(bento.locator('#blog')).toHaveAttribute('data-playing', '')
  await expect(bento.locator('#photos')).not.toHaveAttribute('data-playing', '')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(bento.locator('[data-playing]')).toHaveCount(0)
  await expect.poll(() => bento.evaluate(el => el.getAnimations({ subtree: true }).length)).toBe(0)
  await cards.last().focus()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/cours$/)
})

test('Nos ateliers prend toute la largeur et le clavier accède au déclencheur', async ({ page }) => {
  await page.goto('/')
  const bento = page.locator('#activites')
  await expect(bento.locator('[data-bento] h2')).toHaveText([
    'Nos ateliers', 'Réserver', 'Dans l’atelier', 'Le blog', 'Cours en ligne',
  ])
  const photos = bento.locator('#photos')
  const shutter = photos.getByRole('button', { name: /allumer le flash/i })
  await expect(shutter).toHaveAccessibleDescription('Bientôt disponible')
  await expect(photos.locator('a')).toHaveCount(0)
  await bento.locator('#reserver').focus()
  await page.keyboard.press('Tab')
  await expect(shutter).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(bento.locator('#blog')).toBeFocused()
  const width = await bento.evaluate(el =>
    el.getBoundingClientRect().width - el.querySelector('#couture')!.getBoundingClientRect().width
  )
  expect(Math.abs(width)).toBeLessThan(1)
})

test('le petit plus se rallume à chaque appui sans changer de page', async ({ page }) => {
  await page.goto('/')
  const shutter = page.locator('#photos button')
  const plus = page.locator('#photos [data-plus]')
  const initial = await plus.evaluate(el => getComputedStyle(el).fill)
  for (const key of ['Enter', 'Space']) {
    await shutter.press(key)
    await expect(plus).not.toHaveCSS('fill', initial)
    await expect(plus).toHaveCSS('transform', 'none')
    await expect(shutter).toBeFocused()
    await expect(plus).toHaveCSS('fill', initial)
  }
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await shutter.click()
  await expect(plus).not.toHaveCSS('fill', initial)
  await expect(plus).not.toHaveCSS('transform', 'none')
  await expect(page).toHaveURL('/')
})

test('le passage du dessin au pastel suit le doigt dans les deux sens', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')
  const scene = page.locator('#flocage [data-scene]')
  await page.evaluate(() => document.fonts.ready)
  for (const y of [.93, .49, .93]) {
    await scene.evaluate((el, fraction) => {
      const box = el.getBoundingClientRect()
      scrollBy({ top: box.top + box.height / 2 - fraction * innerHeight, behavior: 'instant' })
    }, y)
    const opacity = () => scene.evaluate(el => Number(getComputedStyle(el, '::before').opacity))
    if (y < .5) await expect.poll(opacity).toBeGreaterThan(.7)
    else await expect.poll(opacity).toBeLessThan(.2)
  }
  await expect(page.locator('#mission [data-scene="3"]')).toBeAttached()
})

test('les tarifs restent lisibles sur petit écran et quand le texte double', async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => document.fonts.ready)
  for (const width of [320, 390, 768, 900, 1024, 1440]) {
    await page.setViewportSize({ width, height: 844 })
    for (const scale of [100, 200]) {
      await page.evaluate(percent => { document.documentElement.style.fontSize = percent + '%' }, scale)
      const problems = await page.locator('#activites').evaluate(el => {
        const machine = el.querySelector('[data-machine]')!.getBoundingClientRect()
        const text = el.querySelector('#tarifs')!.getBoundingClientRect()
        return {
          overflow: document.documentElement.scrollWidth > innerWidth,
          covered: machine.bottom > text.top && machine.top < text.bottom && machine.left + 1 < text.right,
        }
      })
      expect(problems, width + ' px, texte ' + scale + '%').toEqual({ overflow: false, covered: false })
    }
  }
})
