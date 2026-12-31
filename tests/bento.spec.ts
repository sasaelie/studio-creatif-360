import { expect, test } from '@playwright/test'

test('les trois illustrations jouent à l’entrée, au retour et se figent en mouvement réduit', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')
  const bento = page.locator('#activites')
  const cards = bento.locator('[data-bento]')
  await expect(cards).toHaveCount(3)
  await expect(bento.locator('canvas, button, iframe')).toHaveCount(0)
  await page.evaluate(() => document.fonts.ready)
  await bento.evaluate(el => el.scrollIntoView({ behavior: 'instant', block: 'center' }))
  for (const selector of ['[data-needle]', '[data-carnet]', '[data-ordinateur]']) {
    await expect.poll(() => bento.locator(selector).evaluate(el =>
      el.getAnimations({ subtree: true }).some(a => a instanceof CSSAnimation)
    )).toBe(true)
  }
  await expect.poll(() => cards.first().evaluate(el => getComputedStyle(el.firstElementChild!).transform)).toMatch(/matrix3d/)
  await expect(page.locator('[data-pouch]')).toHaveCSS('opacity', '1')
  await page.locator('#tufting').evaluate(el => el.scrollIntoView({ behavior: 'instant' }))
  await expect(bento.locator('[data-playing]')).toHaveCount(0)
  await bento.evaluate(el => el.scrollIntoView({ behavior: 'instant', block: 'center' }))
  await expect(cards.nth(1)).toHaveAttribute('data-playing', '')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(bento.locator('[data-playing]')).toHaveCount(0)
  await expect.poll(() => bento.evaluate(el => el.getAnimations({ subtree: true }).length)).toBe(0)
  await cards.last().focus()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/cours$/)
})

test('le passage du dessin au pastel suit le doigt dans les deux sens', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')
  const scene = page.locator('#tufting [data-scene]')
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
