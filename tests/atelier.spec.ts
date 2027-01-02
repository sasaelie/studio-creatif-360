import { expect, test } from '@playwright/test'

test('le dessin accompagne la lecture dans les deux sens et après rotation', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')
  const story = page.locator('#au-fil')
  await expect(story).toHaveAttribute('data-filigrane', '')
  await page.evaluate(() => document.fonts.ready)
  const steps = story.locator('[data-etape]')
  const pictures = steps.locator('[data-scene]')
  await expect(steps).toHaveCount(2)
  await expect(pictures).toHaveCount(2)
  await expect(steps.first()).toHaveAttribute('id', 'dessin')
  await expect(steps.last()).toHaveAttribute('id', 'flocage')
  await expect(pictures.first()).toHaveAttribute('data-scene', '0')
  await expect(pictures.last()).toHaveAttribute('data-scene', '2')
  for (const index of [0, 1, 0]) {
    await pictures.nth(index).evaluate(element => {
      // Centrer le dessin indépendamment de la marge de défilement du menu.
      const rect = element.getBoundingClientRect()
      window.scrollBy({ top: rect.top + (rect.height - innerHeight) / 2, behavior: 'instant' })
    })
    await expect.poll(() => pictures.evaluateAll(items => items.map(item =>
      parseFloat(getComputedStyle(item).getPropertyValue('--couleur')) > .7
    ))).toEqual([index === 0, index === 1])
    await expect(pictures.nth(index)).toBeInViewport()
    await expect(steps.nth(index).locator('h2')).toBeInViewport()
  }
  await page.setViewportSize({ width: 844, height: 390 })
  await expect(pictures.first()).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  const paragraphs = steps.last().locator('p')
  await expect(paragraphs).toHaveCount(2)
  for (const paragraph of await paragraphs.all()) await expect(paragraph).toBeVisible()
  await page.setViewportSize({ width: 390, height: 844 })
  await expect(story).toHaveAttribute('data-filigrane', '')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(story).not.toHaveAttribute('data-filigrane', '', { timeout: 10000 })
  for (const picture of await pictures.all()) {
    await expect(picture).toBeVisible()
    await expect(picture).toHaveCSS('animation-name', 'none')
    expect(await picture.evaluate(el => getComputedStyle(el, '::before').transform)).toBe('none')
  }
})

test('le dessin ralentit derrière le texte et retrouve sa couleur en remontant', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')
  await page.evaluate(() => document.fonts.ready)
  const scene = page.locator('#dessin [data-scene]')
  await expect(page.locator('#au-fil')).toHaveAttribute('data-filigrane', '')
  for (const centre of [.5, .18, .5]) {
    await scene.evaluate((el, fraction) => {
      const rect = el.getBoundingClientRect()
      window.scrollBy({ top: rect.top + rect.height / 2 - fraction * innerHeight, behavior: 'instant' })
    }, centre)
    await expect.poll(() => scene.evaluate((el, milieu) => {
      const calque = getComputedStyle(el, '::before')
      const decalage = new DOMMatrixReadOnly(calque.transform).m42
      const opacite = Number(calque.opacity)
      if (milieu) return Math.abs(decalage) < 2 && opacite > .7
      if (decalage < 30 || opacite >= .4) return false
      if (matchMedia('(min-width: 48.01rem)').matches) return true
      const texte = el.nextElementSibling!.getBoundingClientRect()
      return el.getBoundingClientRect().bottom + decalage > texte.top + 100
    }, centre === .5)).toBe(true)
  }
})

test('les dessins restent visibles sans mouvement et la fiche couture mène aux séances', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('#au-fil')).not.toHaveAttribute('data-filigrane', '')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('une idée fleurit.')
  const scenes = page.locator('#au-fil [data-etape] [data-scene]')
  await expect(scenes).toHaveCount(2)
  for (const scene of await scenes.all()) await expect(scene).toBeVisible()
  await expect.poll(() => page.evaluate(() => performance.getEntriesByType('resource').filter(
    entry => entry.name.includes('recit-couleur.webp'),
  ).length)).toBe(1)
  await page.locator('#activites a#couture').click()
  await expect(page).toHaveURL(/\/ateliers$/)
  const main = page.getByRole('main')
  await expect(main.locator('a[href="/#activites"]')).toHaveAccessibleName(/Retour au Studio/i)
  await expect(main.getByRole('heading', { level: 1 })).toHaveAccessibleName('Nos ateliers à Liège')
  await expect(main).not.toContainText(/tufting/i)
  const course = main.locator('a[href="/ateliers/couture"]')
  await expect(course).toHaveCount(1)
  await expect(course).toHaveAccessibleName(/Cours de couture/i)
  await course.click()
  await expect(page).toHaveURL(/\/ateliers\/couture$/)
  await expect(main.locator('a[href="/ateliers"]')).toHaveAccessibleName(/Retour aux ateliers/i)
  await expect(main.getByRole('heading', { level: 1 })).toHaveAccessibleName('Cours de couture')
  await expect(main.getByRole('heading', { level: 2, name: 'Au programme' })).toBeVisible()
  await expect(main.locator('dl > div')).toHaveText([/Enfants\s*2\s*h\s*20\s*€/, /Adultes\s*3\s*h\s*30\s*€/])
  const booking = main.getByRole('link', { name: 'Réserver une séance' })
  await expect(booking).toHaveAttribute('href', '/reservation')
  await booking.click()
  await expect(page).toHaveURL(/\/reservation$/)
  await expect(main.locator('#collectifs [data-seances]')).toBeVisible()
})

test.describe('Catalogue tactile', () => {
  test.use({ hasTouch: true })

  test('Dessin et flocage se colore sans réserver et la couture donne directement accès au calendrier', async ({ page }) => {
    await page.goto('/ateliers')
    const main = page.getByRole('main')
    const upcoming = main.locator('[data-upcoming]')
    await expect(upcoming).toHaveCount(1)
    await expect(main.getByRole('heading', { level: 2, name: /dessin|flocage/i })).toHaveAccessibleName('Dessin et flocage')
    await expect(upcoming).toContainText('En préparation')
    await expect(upcoming.locator('a, form')).toHaveCount(0)
    const color = upcoming.getByRole('button', { name: /Colorer l’illustration/i })
    await expect(color).toBeEnabled()
    const resting = await upcoming.evaluate(el => getComputedStyle(el).filter)
    expect(resting).toMatch(/grayscale\(0\.\d+\)/)
    await color.press('Enter')
    await expect(upcoming).toHaveAttribute('data-color', 'true')
    await expect(upcoming).toHaveCSS('filter', 'grayscale(0)')
    await expect(upcoming).toHaveCSS('transform', 'none')
    await expect(color).toBeFocused()
    await expect(upcoming).toHaveAttribute('data-color', 'false')
    await expect(upcoming).toHaveCSS('filter', resting)

    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await color.tap()
    await expect(upcoming).toHaveCSS('filter', 'grayscale(0)')
    await expect(upcoming).toHaveCSS('filter', resting)
    await expect(page).toHaveURL(/\/ateliers$/)
    await expect(main.locator('[data-seances]')).toHaveCount(0)
    const booking = main.getByRole('link', { name: 'Réserver une séance' })
    await expect(booking).toHaveAttribute('href', '/reservation')
    await booking.tap()
    await expect(page).toHaveURL(/\/reservation$/)
    await expect(main.locator('#collectifs [data-seances]')).toBeVisible()
  })
})

test('le dessin et le flocage sont les deux étapes du même atelier en préparation', async ({ page }) => {
  await page.goto('/')
  const story = page.locator('#au-fil')
  await expect(page.locator('main')).not.toContainText(/tufting/i)
  await expect(page.locator('a[href$="#tufting"]')).toHaveCount(0)
  await expect(story).toHaveAccessibleName('Dessin et flocage, un atelier en préparation')
  await expect(story.locator('#dessin').getByText('Étape 1 · Dessin', { exact: true })).toBeVisible()
  await expect(story.locator('#flocage').getByText('Étape 2 · Flocage', { exact: true })).toBeVisible()
  await expect(story.locator('a, button, iframe')).toHaveCount(0)
  await expect(page.locator('#programme h2')).toHaveText('Les prochains ateliers')
  await page.locator('#mission a').click()
  await expect(page).toHaveURL(/\/notre-mission$/)
  await expect(page.locator('main')).not.toContainText(/tufting/i)
  await expect(page.locator('main')).toContainText(/dessin/i)
  await expect(page.locator('main')).toContainText(/flocage/i)
  await expect(page.locator('main')).toContainText(/cours particulier/i)
  await expect(page.locator('main')).toContainText('Les inscriptions à cet atelier ne sont pas encore ouvertes.')
})

test('les projets privés et l’anniversaire restent séparés du calendrier des cours collectifs', async ({ page }) => {
  const main = page.getByRole('main')
  for (const path of ['/ateliers/couture', '/notre-mission']) {
    await page.goto(path)
    const projects = main.getByRole('link', { name: 'Découvrir les ateliers privés' })
    await expect(projects).toHaveAttribute('href', '/ateliers/prives')
    await projects.click()
    await expect(page).toHaveURL(/\/ateliers\/prives$/)
    await expect(main.getByRole('heading', { level: 1 })).toHaveText('Cours particuliers et ateliers privés')
  }
  await expect(main.locator('form, [data-seances], a[href*="reservation"], input[type=date], input[type=time]')).toHaveCount(0)
  await expect(main).toContainText('Les réservations ne sont pas encore ouvertes.')
  await main.getByRole('link', { name: 'Retour aux ateliers' }).click()
  await expect(page).toHaveURL(/\/ateliers#prive$/)
  const section = main.getByRole('region', { name: 'Cours particuliers et ateliers privés' })
  await expect(section).toHaveAttribute('id', 'prive')
  await expect(section).toBeInViewport()
  await expect(main.locator('[data-seances], fieldset, details')).toHaveCount(0)
  await expect(section.getByRole('link', { name: 'Découvrir les projets' })).toHaveAttribute('href', '/ateliers/prives')
  const birthday = main.locator('#prive + #anniversaire')
  await expect(birthday).toBeVisible()
  const contact = birthday.locator('a[href^="mailto:"], a[href^="https://wa.me/"]')
  await expect(contact).toHaveCount(1)
  const url = new URL((await contact.getAttribute('href'))!)
  expect(url.searchParams.get(url.protocol === 'mailto:' ? 'body' : 'text')).toContain('anniversaire')
  for (const path of ['/reservation', '/reservation?vue=organiser']) {
    await page.goto(path)
    await expect(main.locator('#collectifs [data-seances]')).toHaveCount(1)
    await expect(main.locator('#prive, #anniversaire')).toHaveCount(0)
    await expect(main.getByRole('link', { name: /Demander un atelier privé|Préparer un anniversaire/i })).toHaveCount(0)
  }
  for (const id of ['prive', 'anniversaire']) {
    await page.goto('/reservation#' + id)
    await expect(page).toHaveURL(new RegExp('/ateliers#' + id + '$'))
    await expect(main.locator('#' + id)).toBeInViewport()
  }
})

test.describe('Ateliers privés', () => {
  test.use({ hasTouch: true })

  test('trois projets à découvrir dans le menu en croix, sans réservation ni envoi', async ({ page }) => {
    const sent: string[] = []
    page.on('request', request => { if (request.method() === 'POST') sent.push(request.url()) })
    await page.goto('/ateliers#prive')
    await page.locator('#prive').getByRole('link', { name: 'Découvrir les projets' }).tap()
    await expect(page).toHaveURL(/\/ateliers\/prives$/)
    const main = page.getByRole('main')
    const story = main.getByRole('article')
    await expect(story).toBeVisible()
    await expect(story.locator('img[src*="atelier.svg"]')).toHaveCount(0)
    await expect(story.locator('figure:empty, figure img:not([alt]), figure img[alt=""]')).toHaveCount(0)
    await expect(story.locator('section h2')).toHaveText(['Une place à notre table', 'De la coupe à l’essayage'])
    const group = main.getByRole('group', { name: 'Découvrir un modèle de couture' })
    await expect(main.locator('article + section fieldset')).toBeVisible()
    expect(await story.evaluate(node => node.getBoundingClientRect().bottom <=
      document.querySelector('main fieldset')!.getBoundingClientRect().top)).toBe(true)
    const items = group.getByRole('radio')
    await expect(items).toHaveCount(3)
    await expect(group).not.toContainText(/corset/i)
    await expect(group.getByText('À venir', { exact: true })).toHaveCount(6)
    const separators = await group.locator(':scope > div').evaluateAll(cells => cells.map(cell => {
      const tile = cell.querySelector('label') ?? cell
      return {
        right: getComputedStyle(tile, '::after').content !== 'none',
        bottom: getComputedStyle(tile, '::before').content !== 'none',
      }
    }))
    expect(separators.map(line => line.right)).toEqual([true, false, true, false, true, false])
    expect(separators.map(line => line.bottom)).toEqual([true, true, true, true, false, false])
    const kimono = group.getByRole('radio', { name: 'Kimono', exact: true })
    await expect(kimono).toBeChecked()
    await kimono.press('ArrowRight')
    const training = group.getByRole('radio', { name: 'Training large stylisé' })
    await expect(training).toBeChecked()
    await expect(training).toBeFocused()
    await expect(group.locator('#detail-training')).toBeVisible()
    await expect(group.locator('#detail-kimono')).not.toBeVisible()
    await expect(training).toHaveAccessibleDescription(/À venir/)
    const magazine = group.getByRole('link', { name: 'Feuilleter le magazine' })
    await expect(magazine).toHaveCount(1)
    await expect(magazine).toHaveAttribute('href', '/ateliers/prives/training')
    for (const [name, id] of [['Djellaba', 'djellaba'], ['Kimono', 'kimono']]) {
      const current = group.getByRole('radio', { name, exact: true })
      await current.tap()
      await expect(current).toBeChecked()
      await expect(group.locator('#detail-' + id)).toBeVisible()
      await expect(group.locator('p:visible')).toHaveCount(1)
      await expect(magazine).toHaveAttribute('href', '/ateliers/prives/' + id)
    }
    await expect(page).toHaveURL(/\/ateliers\/prives$/)
    expect(sent).toEqual([])
  })

  test('le menu conserve deux colonnes sur petit écran et reste utilisable sans script', async ({ browser, baseURL }) => {
    const page = await browser.newPage({ baseURL, javaScriptEnabled: false, reducedMotion: 'reduce' })
    try {
      await page.goto('/ateliers#prive')
      await page.locator('#prive').getByRole('link', { name: 'Découvrir les projets' }).press('Enter')
      await expect(page).toHaveURL(/\/ateliers\/prives$/)
      const menu = page.locator('main fieldset')
      await expect(menu).toBeVisible()
      for (const width of [320, 390, 768, 1024, 1440]) {
        await page.setViewportSize({ width, height: 844 })
        const bounds = await menu.boundingBox()
        const cells = menu.locator('label')
        const boxes = await cells.evaluateAll(nodes => nodes.map(node => {
          const { left, right, top, height } = node.getBoundingClientRect()
          return { left, right, top, height, fits: node.scrollWidth <= node.clientWidth + 1 }
        }))
        expect(boxes).toHaveLength(3)
        expect(boxes[0].top).toBe(boxes[1].top)
        expect(boxes[0].right).toBeLessThanOrEqual(boxes[1].left + 1)
        expect(boxes[2].top).toBeGreaterThan(boxes[0].top)
        expect(boxes[2].left).toBe(boxes[0].left)
        expect(bounds).not.toBeNull()
        expect(boxes.every(box => box.height >= 44 && box.fits && box.left >= bounds!.x &&
          box.right <= bounds!.x + bounds!.width && box.right <= width)).toBe(true)
      }
      for (const [name, id] of [['Training large stylisé', 'training'], ['Djellaba', 'djellaba']]) {
        await menu.getByRole('radio', { name, exact: true }).click()
        await expect(menu.locator('#detail-' + id)).toBeVisible()
        await expect(menu.getByRole('link', { name: 'Feuilleter le magazine' })).toHaveAttribute('href', '/ateliers/prives/' + id)
      }
    } finally { await page.close() }
  })
})
