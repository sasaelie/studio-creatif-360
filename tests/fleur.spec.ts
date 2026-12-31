import { expect, test, type Page } from '@playwright/test'

async function position(page: Page) {
  return page.locator('[data-fleur]').evaluate(fleur => {
    const r = fleur.getBoundingClientRect()
    return { x: r.x + r.width / 2, y: r.y + r.height / 2, scroll: scrollY }
  })
}

test('la fleur se soulève et se pose au-dessus de la machine sans suivre le récit', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')
  await page.evaluate(() => document.fonts.ready)
  const flower = page.locator('[data-fleur]')
  await expect(flower).toBeVisible({ timeout: 12000 })
  await expect(flower).toHaveCSS('pointer-events', 'none')
  const start = await position(page)
  const barrette = await page.locator('[data-table]').evaluate(el => {
    const r = el.getBoundingClientRect()
    return { x: r.x + r.width * .169, y: r.y + r.height * .347 }
  })
  expect(Math.hypot(start.x - barrette.x, start.y - barrette.y)).toBeLessThan(2)
  const initialWidth = await flower.evaluate(el => el.getBoundingClientRect().width)
  const ombre = () => flower.evaluate(el => getComputedStyle(el).filter)
  const initiale = await ombre()
  await page.evaluate(() => scrollTo({ top: 56, behavior: 'instant' }))
  await expect.poll(ombre).not.toBe(initiale)
  await expect.poll(() => flower.evaluate(el => Number(getComputedStyle(el).getPropertyValue('--envol')))).toBeGreaterThan(.8)
  const enVol = await position(page)
  // Mesurer dans la page pour exclure une montée due au seul défilement.
  expect(enVol.y + enVol.scroll).toBeLessThan(start.y - 15)
  expect(await flower.evaluate(el => el.getBoundingClientRect().width)).toBeGreaterThan(initialWidth * 1.5)
  const verifierArret = async (selecteur: string) => {
    await page.locator(selecteur).evaluate(el => el.scrollIntoView({ behavior: 'instant', block: 'center' }))
    await expect.poll(() => flower.evaluate(el => {
      const fleur = el.getBoundingClientRect()
      const carte = document.querySelector('#couture')!.getBoundingClientRect()
      const x = carte.right - (fleur.left + fleur.width / 2)
      const y = fleur.top + fleur.height / 2 - carte.top
      return x >= 7 && x <= 16 && y > 28 && y < 36
    })).toBe(true)
  }
  await verifierArret('#reserver')
  await verifierArret('#dessin [data-scene]')
  await verifierArret('#mission [data-scene]')
  await expect(flower).not.toBeInViewport()
  await page.evaluate(() => window.scrollTo({ top: 0, behavior:'instant' }))
  await expect.poll(async () => {
    const current = await position(page)
    return Math.hypot(current.x - start.x, current.y - start.y)
  }).toBeLessThan(3)
  await page.setViewportSize({ width: 844, height: 390 })
  await verifierArret('#flocage [data-scene]')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(flower).toBeHidden()
  await expect(page.locator('[data-fleur-depart]')).toHaveCSS('opacity', '1')
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await verifierArret('#flocage [data-scene]')
})

test('les trois personnages saluent une fois puis reprennent leur pose', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')
  const salut = page.locator('[data-table] svg[data-pret]')
  await expect(salut).toBeAttached()
  const bras = salut.locator('[data-bras]')
  await expect(bras).toHaveCount(3)
  const gestes = await bras.evaluateAll(elements => elements.map(el => {
    const geste = el.getAnimations()[0]
    return [geste.effect!.getTiming().delay, geste.effect!.getTiming().iterations]
  }))
  expect(new Set(gestes.map(g => g[0])).size).toBe(3)
  expect(gestes.every(g => g[1] === 1)).toBe(true)
  const ecart = await salut.evaluate(svg => {
    const horaire = (nom: string) => {
      const bras = svg.querySelector('[data-salut="' + nom + '"] [data-bras]')!
      const t = bras.getAnimations()[0].effect!.getComputedTiming()
      return { debut: t.delay ?? 0, duree: Number(t.duration) }
    }
    const adulte = horaire('mascotte')
    const enfant = horaire('enfant')
    // Au début de la descente les doigts sont encore à hauteur du visage.
    return adulte.debut + .8 * adulte.duree - (enfant.debut + enfant.duree)
  })
  expect(ecart).toBeGreaterThan(0)
  await expect.poll(() => salut.locator('[data-salut]').evaluateAll(groupes =>
    groupes.every(g => getComputedStyle(g).opacity === '0' && g.getAnimations().length === 0)
  ), { timeout: 9000 }).toBe(true)
})

test('le dessin est fixe et la navigation est disponible en mouvement réduit', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('[data-fleur]')).toBeHidden()
  await expect(page.locator('[data-fleur-depart]')).toBeVisible()
  await expect(page.locator('[data-fleur-depart]')).toHaveCSS('opacity', '1')
  await expect(page.locator('[data-salut]').first()).toBeHidden()
  await page.locator('#reserver').click()
  await expect(page).toHaveURL(/\/reservation$/)
  await expect(page.locator('#collectifs [data-seances]')).toHaveCount(1)
})

test('les trois paumes gardent leurs proportions pendant le lever et le retour', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')
  const salut = page.locator('[data-table] svg[data-pret]')
  await expect(salut).toBeAttached()
  const mesures = await salut.evaluate(svg => Array.from(svg.querySelectorAll<SVGGElement>('[data-salut]')).map(personnage => {
    const bras = personnage.querySelector('[data-bras]')!
    const paume = personnage.querySelector<SVGGElement>('[data-paume]')!
    const geste = bras.getAnimations()[0].effect!.getTiming()
    const animations = personnage.getAnimations({ subtree: true })
    animations.forEach(a => a.pause())
    return [.01, .12, .25, .48, .72, .9, .99].map(t => {
      animations.forEach(a => { a.currentTime = (geste.delay ?? 0) + Number(geste.duration) * t })
      const m = paume.getCTM()!
      return { proportion: Math.hypot(m.a, m.b) / Math.hypot(m.c, m.d), taille: Math.hypot(m.a, m.b) }
    })
  }))
  expect(mesures).toHaveLength(3)
  for (const main of mesures) {
    for (const instant of main) {
      expect(instant.proportion).toBeCloseTo(1, 3)
      expect(instant.taille).toBeCloseTo(main[0].taille, 3)
    }
  }
})
