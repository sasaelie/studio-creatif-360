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
  await expect(course).toHaveAccessibleDescription('Débutants · dès 20 € la séance')
  await course.click()
  await expect(page).toHaveURL(/\/ateliers\/couture$/)
  await expect(main.locator('a[href="/ateliers"]')).toHaveAccessibleName(/Retour aux ateliers/i)
  await expect(main.getByRole('heading', { level: 1 })).toHaveAccessibleName('Cours de couture')
  await expect(main.getByRole('heading', { level: 2, name: 'Au programme' })).toBeVisible()
  await expect(main.getByRole('heading', { level: 2, name: 'Tarifs des cours pour débutants' })).toBeVisible()
  await expect(main.locator('dl > div')).toHaveText([/Enfants\s*2\s*h\s*20\s*€/, /Adultes\s*3\s*h\s*30\s*€/])
  await expect(main).toContainText('Pour les autres cours, le tarif figure sur la fiche de chaque atelier.')
  const firstClass = /Pour votre premier cours, vous n’avez rien à apporter\. [^.]*y compris une machine à coudre/
  await expect(main).toContainText(firstClass)
  const booking = main.getByRole('link', { name: 'Réserver une séance' })
  await expect(booking).toHaveAttribute('href', '/reservation')
  await booking.click()
  await expect(page).toHaveURL(/\/reservation$/)
  await expect(main.locator('#collectifs [data-seances]')).toBeVisible()
  await expect(main).toContainText(firstClass)
})

test.describe('Catalogue tactile', () => {
  test.use({ hasTouch: true })

  test('la carte anniversaire ouvre le cours privé avant toute demande de contact', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 740 })
    const sent: string[] = []
    page.on('request', request => {
      if (request.method() === 'POST' || request.url().startsWith('https://wa.me/')) sent.push(request.method())
    })
    await page.goto('/ateliers')
    const main = page.getByRole('main')
    const card = main.locator('#anniversaire')
    const discover = card.getByRole('link', { name: 'Préparer un anniversaire' })
    await expect(discover).toHaveAttribute('href', '/ateliers/anniversaire')
    await discover.tap()
    await expect(page).toHaveURL(/\/ateliers\/anniversaire$/)
    await expect(main.getByRole('heading', { level: 1 })).toHaveAccessibleName(/anniversaire/i)
    await expect(main).toContainText(/cours de couture/i)
    await expect(main).toContainText(/animatrice/i)
    await expect(main).toContainText(/(?:cinq|5)\s+places/i)
    await expect(main).toContainText(/réservées|rien que pour vous|exclusivement/i)
    await expect(main).toContainText(/cadeau|offrir|offrez/i)
    await expect(main).toContainText(/bougies?/i)
    await expect(main).toContainText(/privé|à huis clos/i)
    await expect(main.locator('form, [data-seances], a[href*="/reservation"]')).toHaveCount(0)
    const contact = main.locator('a[href^="mailto:"], a[href^="https://wa.me/"]')
    await expect(contact).toHaveCount(1)
    await expect(contact).toHaveAccessibleName(/\S/)
    const url = new URL((await contact.getAttribute('href'))!)
    expect(url.searchParams.get(url.protocol === 'mailto:' ? 'body' : 'text')).toMatch(/anniversaire/i)
    await page.evaluate(() => document.fonts.ready)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    const back = main.locator('a[href="/ateliers#anniversaire"]')
    await expect(back).toHaveAccessibleName(/ateliers/i)
    await back.press('Enter')
    await expect(page).toHaveURL(/\/ateliers#anniversaire$/)
    await expect(card).toBeInViewport()
    expect(sent).toEqual([])
  })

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
    await expect(main.getByRole('heading', { level: 1 })).toHaveText('Ateliers privés')
  }
  await expect(main.locator('form, [data-seances], a[href*="reservation"], input[type=date], input[type=time]')).toHaveCount(0)
  await expect(page.getByText('Réservations à venir.', { exact: true })).toBeVisible()
  await page.getByRole('link', { name: 'Retour aux ateliers' }).click()
  await expect(page).toHaveURL(/\/ateliers#prive$/)
  const section = main.getByRole('region', { name: 'Cours particuliers et ateliers privés' })
  await expect(section).toHaveAttribute('id', 'prive')
  await expect(section).toBeInViewport()
  await expect(main.locator('[data-seances], fieldset, details')).toHaveCount(0)
  await expect(section.getByRole('link', { name: 'Découvrir les projets' })).toHaveAttribute('href', '/ateliers/prives')
  const birthday = main.locator('#prive + #anniversaire')
  await expect(birthday).toBeVisible()
  await expect(birthday.locator('a[href^="mailto:"], a[href^="https://wa.me/"]')).toHaveCount(0)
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

  test('les trois silhouettes mènent directement aux magazines, sans réservation ni envoi', async ({ page }) => {
    const sent: string[] = []
    page.on('request', request => { if (request.method() === 'POST') sent.push(request.url()) })
    await page.goto('/ateliers#prive')
    await page.locator('#prive').getByRole('link', { name: 'Découvrir les projets' }).tap()
    await expect(page).toHaveURL(/\/ateliers\/prives$/)
    const main = page.getByRole('main')
    await expect(main.locator('fieldset, input, form, a[href*="reservation"]')).toHaveCount(0)
    await expect(main).not.toContainText(/corset|feuilleter le magazine/i)
    await expect(main.getByText('À venir', { exact: true })).toHaveCount(0)
    const projects = [
      { id: 'kimono', name: 'La veste kimono', caption: 'Cinq coupes', images: 1 },
      { id: 'training', name: 'Le training large stylisé', caption: 'Deux pièces', images: 1 },
      { id: 'djellaba', name: 'La djellaba', caption: 'Deux coupes', images: 2 },
    ]
    const links = main.locator('a[href^="/ateliers/prives/"]')
    await expect(links).toHaveCount(projects.length)
    await expect(links.first().locator('img')).toBeInViewport()
    for (let index = 0; index < projects.length; index++) {
      const { id, name, caption, images } = projects[index]
      const link = links.nth(index)
      await expect(link).toHaveAttribute('href', '/ateliers/prives/' + id)
      await expect(link).toHaveAccessibleName(new RegExp(name, 'i'))
      await expect(link.getByRole('heading', { level: 2, name, exact: true })).toBeVisible()
      await expect(link.getByText(caption, { exact: true })).toBeVisible()
      await expect(link.locator('img')).toHaveCount(images)
      for (const image of await link.locator('img').all()) {
        await expect(image).toHaveAttribute('alt', /\S/)
        await expect(image).toHaveCSS('object-fit', 'contain')
      }
    }

    const details = page.locator('details').filter({ hasText: 'Comment se déroule l’atelier ?' })
    const paragraphs = details.locator('p')
    await expect(paragraphs).toHaveCount(2)
    await expect(paragraphs.first()).toBeHidden()
    await details.locator('summary').tap()
    for (const paragraph of await paragraphs.all()) await expect(paragraph).toBeVisible()
    await details.locator('summary').press('Enter')
    await expect(paragraphs.first()).toBeHidden()
    expect(sent).toEqual([])
  })

  test('les silhouettes alternent sur mobile et se parcourent au clavier sans script', async ({ browser, baseURL }) => {
    const page = await browser.newPage({ baseURL, javaScriptEnabled: false, reducedMotion: 'reduce' })
    try {
      await page.goto('/ateliers#prive')
      await page.locator('#prive').getByRole('link', { name: 'Découvrir les projets' }).press('Enter')
      await expect(page).toHaveURL(/\/ateliers\/prives$/)
      const links = page.locator('main a[href^="/ateliers/prives/"]')
      await expect(links).toHaveCount(3)
      await page.evaluate(() => document.fonts.ready)
      for (const width of [320, 390, 768, 1024, 1440]) {
        await page.setViewportSize({ width, height: 844 })
        const boxes = await links.evaluateAll(nodes => nodes.map(node => {
          const { left, right, top, bottom, height } = node.getBoundingClientRect()
          const title = node.querySelector('h2')!.getBoundingClientRect()
          const images = Array.from(node.querySelectorAll('img'), img => img.getBoundingClientRect())
          return {
            top, bottom,
            fits: height >= 44 && left >= 0 && right <= innerWidth + 1 &&
              images.every(img => img.width > 0 && img.left >= left - 1 && img.right <= right + 1),
            imageOnRight: images.every(img => img.left >= title.right - 1),
            imageOnLeft: images.every(img => img.right <= title.left + 1),
          }
        }))
        expect(boxes.every(box => box.fits), String(width)).toBe(true)
        if (width <= 768) {
          expect(boxes[0].bottom).toBeLessThan(boxes[1].top)
          expect(boxes[1].bottom).toBeLessThan(boxes[2].top)
          expect(boxes[0].imageOnRight && boxes[1].imageOnLeft && boxes[2].imageOnRight).toBe(true)
        }
      }
      await links.first().focus()
      await page.keyboard.press('Tab')
      await expect(links.nth(1)).toBeFocused()
      await page.keyboard.press('Tab')
      await expect(links.last()).toBeFocused()
      await page.keyboard.press('Enter')
      await expect(page).toHaveURL('/ateliers/prives/djellaba')
    } finally { await page.close() }
  })
})
