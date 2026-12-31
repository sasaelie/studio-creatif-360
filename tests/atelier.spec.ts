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
  await expect(main).not.toContainText(/tufting/i)
  for (const name of ['Dessin', 'Flocage']) {
    const upcoming = main.getByRole('listitem').filter({ has: page.getByRole('heading', { name, exact: true }) })
    await expect(upcoming).toContainText('En préparation')
    await expect(upcoming.locator('a, button')).toHaveCount(0)
  }
  await main.locator('a[href="/ateliers/couture"]').click()
  await expect(page).toHaveURL(/\/ateliers\/couture$/)
  await expect(main.locator('a[href="/ateliers"]')).toHaveAccessibleName(/Retour aux ateliers/i)
  await expect(main.locator('dl > div')).toHaveText([/Enfants\s*2\s*h\s*20\s*€/, /Adultes\s*3\s*h\s*30\s*€/])
  await main.getByRole('link', { name: /Voir les dates/i }).click()
  await expect(page).toHaveURL(/#programme$/)
  await expect(page.locator('#programme [data-seances]')).toBeVisible()
  await expect(page.locator('#programme h2')).toHaveText('Les prochains ateliers')
  await expect(page.locator('#programme h2')).toBeInViewport()
})

test('les ateliers en projet sont distincts des séances de couture', async ({ page }) => {
  await page.goto('/')
  const story = page.locator('#au-fil')
  const projects = ['Dessin', 'Flocage']
  await expect(page.locator('main')).not.toContainText(/tufting/i)
  await expect(page.locator('a[href$="#tufting"]')).toHaveCount(0)
  for (const name of projects) {
    await expect(story.getByText(name + ' · en projet', { exact: true })).toBeVisible()
  }
  await expect(story.locator('a, button, iframe')).toHaveCount(0)
  await expect(page.locator('#programme h2')).toHaveText('Les prochains ateliers')
  await page.locator('#mission a').click()
  await expect(page).toHaveURL(/\/notre-mission$/)
  await expect(page.locator('main')).not.toContainText(/tufting/i)
  for (const name of projects) await expect(page.locator('main')).toContainText(name.toLowerCase())
  await expect(page.locator('main')).toContainText(/cours particulier/i)
  await expect(page.locator('main')).toContainText('Les inscriptions à ces ateliers ne sont pas encore ouvertes.')
})

test('la demande privée et l’anniversaire restent séparés du calendrier des cours collectifs', async ({ page }) => {
  await page.goto('/ateliers/couture')
  const main = page.getByRole('main')
  const request = main.getByRole('link', { name: /Demander un atelier privé/i })
  await expect(request).toHaveAttribute('href', '/ateliers#prive')
  await request.click()
  await expect(page).toHaveURL(/\/ateliers#prive$/)
  await expect(main.locator('#prive')).toBeInViewport()
  await expect(main.locator('[data-seances]')).toHaveCount(0)
  for (const [id, topic] of [['prive', 'atelier privé'], ['anniversaire', 'anniversaire']]) {
    const section = main.locator('#' + id)
    await expect(section).toBeVisible()
    const contact = section.locator('a[href^="mailto:"], a[href^="https://wa.me/"]')
    await expect(contact).toHaveCount(1)
    const url = new URL((await contact.getAttribute('href'))!)
    expect(url.searchParams.get(url.protocol === 'mailto:' ? 'body' : 'text')).toContain(topic)
    await expect(section.locator('form, [data-seances]')).toHaveCount(0)
  }
  for (const path of ['/reservation', '/reservation?vue=organiser']) {
    await page.goto(path)
    await expect(main.locator('#collectifs [data-seances]')).toHaveCount(1)
    await expect(main.locator('#prive, #anniversaire')).toHaveCount(0)
    await expect(main.getByRole('link', { name: /Demander un atelier privé|Préparer un anniversaire/i })).toHaveCount(0)
  }
  await page.goto('/reservation#anniversaire')
  await expect(page).toHaveURL(/\/ateliers#anniversaire$/)
  await expect(main.locator('#anniversaire')).toBeInViewport()
})
