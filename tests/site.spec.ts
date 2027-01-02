import { test, expect, type Page } from '@playwright/test'
import { site } from '../data/site'

async function checkStudioSchedule(page: Page) {
  const schedule = page.locator('main [data-seances]')
  await expect(schedule).toBeVisible()
  await expect(page.locator('iframe')).toHaveCount(0)
  expect(await page.locator('script[src]').evaluateAll(scripts =>
    scripts.every(script => new URL((script as HTMLScriptElement).src).origin === location.origin)
  )).toBe(true)
  if (await schedule.locator('[data-demo], a:has-text("Essayer le calendrier")').count()) return
  const missingConfig = !process.env.STUDIO_SUPABASE_URL || !process.env.STUDIO_SUPABASE_PUBLISHABLE_KEY
  if (missingConfig || !await schedule.locator('[data-calendar], time').count()) {
    const home = new URL(page.url()).pathname === '/'
    const retry = schedule.getByRole('link', { name: 'Réessayer' })
    if (missingConfig || await retry.count()) {
      await expect(schedule.getByRole('status')).toHaveText('Le calendrier n’a pas pu être chargé.')
      await expect(retry).toHaveAttribute('href', '/reservation')
    } else {
      await expect(schedule.getByRole('status')).toHaveText(home
        ? 'Les prochaines dates seront annoncées ici.' : 'Les prochaines dates des ateliers en groupe seront annoncées ici.')
      await expect(retry).toHaveCount(0)
    }
    await expect(page.getByRole('main')).not.toContainText('Choisissez votre groupe, puis une date.')
    await expect(schedule.locator('time, form')).toHaveCount(0)
    const contact = home ? page.getByRole('banner').getByRole('link', { name: /^Contact/ })
      : schedule.getByRole('link', { name: /Poser une question/i })
    await expect(contact).toBeVisible()
    await expect(contact).toHaveAttribute('href', /^(?:mailto:[^\s@?]+@[^\s@?]+|https:\/\/wa\.me\/[1-9]\d{6,14})/i)
  }
}

const paths = ['/', '/ateliers', '/ateliers/couture', '/ateliers/anniversaire', '/ateliers/prives', '/ateliers/prives/kimono', '/ateliers/prives/training', '/ateliers/prives/djellaba', '/notre-mission', '/localisation', '/reservation', '/cours', '/cours/machine', '/cours/tissu', '/cours/patron', '/blog', '/blog/chouchou', '/blog/materiel', '/patron-gratuit', '/mentions-legales', '/rgpd']
const corruptedText = /\u00C3[\u0080-\u00BF]|\u00C2[\u0080-\u00BF]|\u00E2[\u0080-\u00BF\u20AC\u2010-\u2027]|\uFFFD/

test('les liens principaux aboutissent à des pages et les inconnus à une 404', async ({ request, page }) => {
  for (const path of paths) {
    const response = await request.get(path)
    expect(response.status(), path).toBe(200)
    expect(await response.text(), path).not.toMatch(corruptedText)
  }
  for (const path of ['/cours/inconnu', '/blog/inconnu', '/page-inconnue']) {
    const response = await page.goto(path)
    expect(response?.status(), path).toBe(404)
    const main = page.getByRole('main')
    await expect(main.getByRole('heading', { level: 1 })).toHaveText('Cette page n’existe pas')
    await expect(main.getByRole('link', { name: /Retour à l’accueil/ })).toHaveAttribute('href', '/')
    await expect(main.getByRole('link', { name: 'Consulter les ateliers' })).toHaveAttribute('href', '/#programme')
    await expect(page.locator('meta[name="robots"][content*="noindex"]').first()).toBeAttached()
  }
})

test('les pages restent lisibles sans débordement et les images sont entières', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(`${page.url()} : ${error.message}`))
  for (const path of paths) {
    await page.goto(path)
    await page.evaluate(() => document.fonts.ready)
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1)
    expect(await page.locator('body').innerText()).not.toMatch(corruptedText)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), path).toBe(true)
    for (const image of await page.locator('img').all()) {
      await image.scrollIntoViewIfNeeded()
      await expect.poll(() => image.evaluate(element => (element as HTMLImageElement).complete && (element as HTMLImageElement).naturalWidth > 0)).toBe(true)
      expect(await image.evaluate(element => getComputedStyle(element).objectFit)).toBe('contain')
    }
  }
  expect(errors).toEqual([])
})

test('navigation mobile, clavier, ancres et menu paysage', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 })
  await page.goto('/')
  const trigger = page.getByRole('button', { name: 'Menu', exact: true })
  await trigger.click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await expect(page.getByRole('button', { name: 'Fermer', exact: true })).toBeFocused()
  for (let index = 0; index < 8; index++) {
    await page.keyboard.press('Tab')
    expect(await dialog.evaluate(element => element.contains(document.activeElement))).toBe(true)
  }
  await page.keyboard.press('Escape')
  await expect(trigger).toBeFocused()
  await expect(trigger).toHaveAttribute('aria-expanded', 'false')
  await trigger.click()
  await expect(dialog.getByRole('link', { name: 'Patron gratuit' })).toHaveAttribute('href', '/patron-gratuit')
  await expect(dialog.getByRole('link', { name: 'Nous trouver' })).toHaveAttribute('href', '/localisation')
  await page.getByRole('navigation', { name: 'Navigation mobile' }).getByRole('link', { name: 'Nos ateliers', exact: true }).click()
  await expect(dialog).not.toBeVisible()
  await expect(page).toHaveURL(/\/ateliers$/)
  await page.getByRole('link', { name: 'Retour au Studio' }).click()
  await expect(page).toHaveURL(/#activites$/)
  const section = page.locator('#activites')
  await expect(section.getByRole('link')).toHaveCount(7)
  await expect(section.locator('#couture')).toHaveAttribute('href', '/ateliers')
  await expect(section.locator('#reserver')).toHaveAttribute('href', '/reservation')
  await expect(section.locator('#blog')).toHaveAttribute('href', '/blog')
  await expect(section.locator('#cours')).toHaveAttribute('href', '/cours')
  await expect.poll(() => section.evaluate(element => Math.round(element.getBoundingClientRect().top))).toBeLessThan(200)
  const anchorIsVisible = await section.evaluate(element => element.getBoundingClientRect().top > document.querySelector('body > header')!.getBoundingClientRect().bottom)
  expect(anchorIsVisible).toBe(true)
  await page.setViewportSize({ width: 844, height: 390 })
  await trigger.click()
  const action = page.getByRole('navigation', { name: 'Navigation mobile' }).getByRole('link', { name: 'Réserver', exact: true })
  expect(await action.evaluate(element => element.getBoundingClientRect().bottom <= innerHeight)).toBe(true)
  await page.keyboard.press('Escape')
})

test('les tarifs, le contact et les destinations du bento sont disponibles sans JavaScript', async ({ browser, baseURL }) => {
  const page = await browser.newPage({ javaScriptEnabled: false, baseURL })
  try {
    await page.goto('/')
    const title = page.getByRole('heading', { level: 1 })
    await expect(title).toContainText(/ateliers créatifs près de Liège/i)
    const main = page.getByRole('main')
    await expect(main.locator('#activites address')).toContainText('4101 Seraing')
    const bento = main.locator('#activites')
    const catalogue = bento.locator('a#couture')
    await expect(catalogue.getByRole('heading', { level: 2 })).toHaveText('Nos ateliers')
    await expect(catalogue.getByText('Couture pour débutants')).toBeVisible()
    await expect(catalogue).toContainText('5 places par groupe')
    await expect(catalogue.locator('dl#tarifs > div')).toHaveText([
      /Groupe enfants\s*2\s*h\s*20\s*€/i,
      /Groupe adultes\s*3\s*h\s*30\s*€/i,
    ])
    await expect(catalogue).toHaveAttribute('href', '/ateliers')
    const bookingLink = bento.locator('a#reserver')
    await expect(bookingLink).toHaveAccessibleName(/Réserver/i)
    await expect(bookingLink).toHaveAttribute('href', '/reservation')
    const contactLink = page.getByRole('banner').getByRole('link', { name: /^Contact/ })
    await expect(contactLink).toBeVisible()
    await expect(contactLink).toHaveAccessibleName(/question|contact|écrire|whatsapp|e-mail/i)
    await expect(contactLink).toHaveAttribute('href', /^(?:mailto:[^\s@?]+@[^\s@?]+\.[^\s@?]+|https:\/\/wa\.me\/[1-9]\d{6,14})$/i)

    await expect(bento.getByRole('link')).toHaveCount(7)
    await expect(bento.locator('a[href="/patron-gratuit"]')).toBeVisible()
    await expect(bento.locator('a[href="/localisation"]')).toBeVisible()
    await expect(bento.locator('a[href^="https://www.google.com/maps/dir/"]')).toBeVisible()
    await expect(bento.locator('a[href="/blog"]')).toHaveAccessibleName(/Le blog/i)
    await expect(bento.locator('a[href="/cours"]')).toHaveAccessibleName(/Cours en ligne/i)
    await expect(bento.locator('button, a[href^="/blog/"], a[href^="/cours/"]')).toHaveCount(0)
    const sections = [title, bento, page.locator('#programme'), page.locator('#au-fil'), page.locator('#mission'), page.locator('#questions')]
    const bounds = await Promise.all(sections.map(section => section.evaluate(element => {
      const { top, bottom } = element.getBoundingClientRect()
      return { top, bottom }
    })))
    for (let index = 1; index < bounds.length; index++) {
      expect(bounds[index].top).toBeGreaterThanOrEqual(bounds[index - 1].bottom - 1)
    }
    await checkStudioSchedule(page)
    await bookingLink.click()
    await expect(page).toHaveURL(/\/reservation$/)
    await checkStudioSchedule(page)
    await main.getByRole('link', { name: /Retour aux ateliers/i }).click()
    await expect(page).toHaveURL(/\/ateliers$/)
    await expect(main.locator('#prive')).toBeVisible()
  } finally {
    await page.close()
  }
})

test('tarifs et contact dès 320 px, accès à la réservation au premier écran à 390 px', async ({ page }) => {
  for (const [width, height] of [[320, 640], [390, 844]]) {
    await page.setViewportSize({ width, height })
    await page.goto('/')
    await page.evaluate(() => document.fonts.ready)
    const offer = page.locator('#couture')
    await expect(offer.locator('#tarifs')).toBeInViewport({ ratio: 1 })
    if (width === 390) {
      await expect(page.locator('#reserver').getByText('Réserver', { exact: true })).toBeInViewport({ ratio: 1 })
    }
    await expect(page.getByRole('banner').getByRole('link', { name: /^Contact/ })).toBeInViewport({ ratio: 1 })
  }
})

test('le bandeau de l’ancienne maquette se parcourt au clavier et donne accès aux collections', async ({ page }) => {
  await page.goto('/essai-tissu')
  const style = await page.locator('body > header').evaluate(element => {
    const computed = getComputedStyle(element)
    return { background: computed.backgroundColor, blur: computed.backdropFilter, shadow: computed.boxShadow }
  })
  const alpha = Number(style.background.match(/,\s*([\d.]+)\)$/)?.[1] ?? 1)
  expect(alpha).toBeGreaterThan(0)
  expect(alpha).toBeLessThan(1)
  expect(style.blur).not.toBe('none')
  expect(style.shadow).not.toBe('none')

  const rail = page.getByRole('region', { name: 'Explorer l’atelier', exact: true })
  const strip = rail.getByLabel('Fiches de l’atelier', { exact: true })
  const previous = rail.getByRole('button', { name: 'Fiche précédente', exact: true })
  const next = rail.getByRole('button', { name: 'Fiche suivante', exact: true })
  await expect(strip.locator('[data-emphasis="active"] a')).toHaveAttribute('href', '/blog/chouchou')
  const start = await strip.evaluate(element => element.scrollLeft)
  await expect(previous).toBeEnabled()
  await expect(next).toBeEnabled()
  await next.focus()
  await page.keyboard.press('Enter')
  await expect.poll(() => strip.evaluate(element => element.scrollLeft)).toBeGreaterThan(start)
  await expect(strip.locator('[data-emphasis="active"] a')).toHaveAttribute('href', '/cours/tissu')
  await expect(previous).toBeEnabled()
  await previous.focus()
  await page.keyboard.press('Space')
  await expect(strip.locator('[data-emphasis="active"] a')).toHaveAttribute('href', '/blog/chouchou')
  await previous.click()
  await previous.click()
  await expect.poll(() => strip.evaluate(element => element.scrollLeft)).toBeLessThanOrEqual(1)
  await expect(previous).toBeDisabled()

  await expect(page.locator('#cours')).toBeAttached()
  await expect(page.locator('#blog')).toBeAttached()
  await rail.getByRole('link', { name: 'Découvrir les cours', exact: true }).click()
  await expect(page).toHaveURL(/\/cours$/)
  await expect(page.getByRole('article')).toHaveCount(3)
  await page.goto('/essai-tissu')
  await rail.getByRole('link', { name: 'Tous les articles', exact: true }).click()
  await expect(page).toHaveURL(/\/blog$/)
  await expect(page.getByRole('article')).toHaveCount(2)
})

test('texte agrandi, réduction des animations et repli en cas d’image indisponible', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 })
  await page.goto('/')
  await page.addStyleTag({ content: 'html { font-size: 200% !important; }' })
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await page.goto('/')
  const motion = await page.locator('body > header').evaluate(element => {
    const style = getComputedStyle(element)
    return { transition: style.transitionDuration, animation: style.animationName }
  })
  expect(motion.transition).toBe('0s')
  expect(motion.animation).toBe('none')
  await page.keyboard.press('Tab')
  await expect(page.getByRole('link', { name: 'Aller au contenu', exact: true })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.locator('#contenu')).toBeFocused()
  await page.route('**/_next/image?*', route => {
    if (route.request().url().includes('cours-tissu')) return route.abort()
    return route.continue()
  })
  await page.goto('/cours')
  await expect(page.getByText('Visuel indisponible', { exact: true })).toBeVisible()
})

test('les fiches restent entières sans action d’agrandissement et apportent des repères pratiques', async ({ page }) => {
  for (const path of ['/blog', '/cours', '/blog/chouchou', '/cours/machine']) {
    await page.goto(path)
    await expect(page.getByText('Voir le visuel en grand', { exact: true })).toHaveCount(0)
    for (const image of await page.locator('main img').all()) {
      await image.scrollIntoViewIfNeeded()
      await image.evaluate(element => (element as HTMLImageElement).decode())
      const geometry = await image.evaluate(element => {
        const image = element as HTMLImageElement
        const box = image.getBoundingClientRect()
        return { ratio: box.width / box.height, naturalRatio: image.naturalWidth / image.naturalHeight, link: image.closest('a'), interactive: image.closest('button, [role="button"]') !== null }
      })
      expect(geometry.ratio).toBeCloseTo(geometry.naturalRatio, 2)
      expect(geometry.link).toBeNull()
      expect(geometry.interactive).toBe(false)
    }
  }
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/blog')
  const article = page.getByRole('article').first()
  await expect(article).toContainText('Matériel : chute de tissu, élastique et fil.')
  await expect(article).toContainText('Gestes travaillés : couture droite')
  await expect(article).not.toContainText('Pour prendre confiance')
  const fillRatio = await article.locator('img').evaluate(element => element.getBoundingClientRect().width / element.closest('article')!.getBoundingClientRect().width)
  expect(fillRatio).toBeGreaterThan(.9)
  const heading = article.getByRole('heading').getByRole('link')
  expect(await heading.evaluate(element => getComputedStyle(element).textDecorationLine)).toBe('none')
  await heading.click()
  await expect(page).toHaveURL(/\/blog\/chouchou$/)
})

test('le retour reste sous le menu, même avec le texte agrandi sur petit écran', async ({ page }) => {
  for (const width of [320, 1024]) {
    await page.setViewportSize({ width, height: 740 })
    await page.goto('/blog')
    const back = page.locator('main').getByRole('link', { name: 'Retour à l’accueil', exact: false })
    const gap = () => back.evaluate(element => element.getBoundingClientRect().top - document.querySelector('body > header')!.getBoundingClientRect().bottom)
    await expect.poll(gap).toBeGreaterThanOrEqual(24)
    await page.addStyleTag({ content: 'html { font-size: 200% !important; }' })
    await expect.poll(gap).toBeGreaterThanOrEqual(24)
    const header = page.locator('body > header')
    expect(await header.evaluate(element => element.getBoundingClientRect().height < innerHeight * .4)).toBe(true)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    await expect(back).toBeInViewport()
    const menu = page.getByRole('button', { name: 'Menu', exact: true })
    await expect(menu).toBeVisible()
    await menu.click()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    const menuTitle = dialog.getByRole('heading', { name: 'Le menu', exact: true })
    expect(await menuTitle.evaluate(element => element.getBoundingClientRect().height <= parseFloat(getComputedStyle(element).lineHeight) + 1)).toBe(true)
    expect(await dialog.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true)
    await dialog.getByRole('link', { name: 'Réserver', exact: true }).scrollIntoViewIfNeeded()
    await expect(dialog.getByRole('link', { name: 'Réserver', exact: true })).toBeInViewport()
    await page.keyboard.press('Escape')
    await expect(menu).toBeFocused()
    await back.click()
    await expect(page).toHaveURL(/\/#blog$/)
  }
})

test('les informations confirmées sont cohérentes entre les horaires, la FAQ et les pages', async ({ page }) => {
  await page.goto('/')
  await checkStudioSchedule(page)
  await page.getByText('Combien coûte un cours de couture ?', { exact: true }).click()
  const prices = page.locator('#questions details[open] p')
  await expect(prices).toContainText('La séance pour débutants coûte 20 € pour les enfants (2 h) et 30 € pour les adultes (3 h).')
  await expect(prices).toContainText('Pour les autres cours, le tarif figure sur la fiche de chaque atelier.')
  await page.getByText('Que faut-il apporter au premier cours de couture ?', { exact: true }).click()
  const equipment = page.locator('#questions details[open] p').filter({ hasText: 'rien à apporter' })
  await expect(equipment).toContainText('tout le matériel à votre disposition, y compris une machine à coudre')
  await page.goto('/blog/materiel')
  await expect(page.locator('main')).toContainText('Pour ton premier cours au Studio, tu n’as rien à apporter.')
  await page.goto('/notre-mission')
  await expect(page.getByRole('heading', { name: 'Qui anime les cours de couture ?', exact: true })).toBeVisible()
  await expect(page.locator('main')).toContainText('trois générations')
  await expect(page.locator('main')).toContainText('Les inscriptions à cet atelier ne sont pas encore ouvertes.')
  for (const path of ['/localisation', '/mentions-legales', '/rgpd']) {
    await page.goto(path)
    await expect(page.locator('main')).toContainText('Rue Sous les Vignes 8, boîte 1')
    await expect(page.locator('main')).toContainText('4101 Seraing')
    await expect(page.locator('body')).not.toContainText('Bois de Mont')
  }
  await page.goto('/mentions-legales')
  await expect(page.locator('main')).toContainText('21 août 2026')
  await page.goto('/reservation?atelier=vendredi-enfants')
  await checkStudioSchedule(page)
  await expect(page.locator('main')).not.toContainText('vendredi-enfants')
})

if (process.env.STUDIO_E2E === '1') {
  test('un planning vide reste distinct d’une panne et mène au catalogue', async ({ page, request, baseURL }, info) => {
    test.skip(info.project.name !== 'mobile', 'Le planning fictif est partagé.')
    const api = 'http://127.0.0.1:37391'
    if (baseURL !== 'http://127.0.0.1:3120' || process.env.STUDIO_SUPABASE_URL !== api ||
        process.env.STUDIO_SUPABASE_PUBLISHABLE_KEY !== 'studio-local-publishable' || process.env.VERCEL_ENV === 'production') {
      throw new Error('[site.spec.ts > planning vide] Simulation locale requise.')
    }
    const reset = await request.post(api + '/reset', { headers: { 'x-studio-test': 'reservation' }, maxRedirects: 0 })
    expect(await reset.json()).toEqual({ fixture: 'studio-reservation' })
    for (const path of ['/', '/reservation']) {
      await page.goto(path)
      await checkStudioSchedule(page)
      const schedule = page.locator('main [data-seances]')
      await expect(schedule.getByRole('status')).toContainText('seront annoncées ici.')
      await expect(schedule.getByRole('link', { name: 'Réessayer' })).toHaveCount(0)
    }
    await page.getByRole('link', { name: 'Retour aux ateliers' }).click()
    await expect(page).toHaveURL(/\/ateliers$/)
  })
}

test('le bento ouvre les séances du studio et revient au catalogue sans service tiers', async ({ page, baseURL }) => {
  const external: string[] = []
  page.on('request', request => {
    const url = new URL(request.url())
    if (['document', 'script'].includes(request.resourceType()) && url.origin !== baseURL) external.push(url.origin)
  })
  await page.goto('/')
  await page.locator('#reserver').click()
  await expect(page).toHaveURL(/\/reservation$/)
  await checkStudioSchedule(page)
  await page.getByRole('link', { name: /Retour aux ateliers/ }).click()
  await expect(page).toHaveURL(/\/ateliers$/)
  await expect(page.locator('#anniversaire')).toBeVisible()
  await page.goto('/essai-tissu')
  const rail = page.getByRole('region', { name: 'Explorer l’atelier' })
  const previous = rail.getByRole('button', { name: 'Fiche précédente' })
  await previous.click()
  await previous.click()
  await rail.locator('[data-emphasis="active"] a[href="/reservation"]').click()
  await expect(page).toHaveURL(/\/reservation$/)
  await checkStudioSchedule(page)
  await page.getByRole('link', { name: /Retour aux ateliers/ }).click()
  await expect(page).toHaveURL(/\/ateliers$/)
  await expect(page.locator('#prive')).toBeVisible()
  expect(external).toEqual([])
})

test('le patron reste dans les cours et les trois disponibilités sont lisibles sans lien d’inscription', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('#mission img[src*="patron"]')).toHaveCount(0)
  await expect(page.locator('#mission a')).toHaveAttribute('href', '/notre-mission')
  await expect(page.locator('#cours')).toContainText('Voir les programmes')
  await expect(page.locator('#photos')).toContainText('Bientôt disponible')
  await page.goto('/essai-tissu')
  const actions = page.locator('section').filter({ has: page.locator('h1') }).locator('a')
  await expect(actions).toHaveCount(2)
  await expect(actions.locator('svg')).toHaveCount(2)
  const finish = await actions.evaluateAll(items => items.map(el => {
    const style = getComputedStyle(el)
    return [style.backgroundImage, style.color, style.boxShadow, style.minHeight]
  }))
  expect(finish[0]).toEqual(finish[1])
  expect(finish[0][2]).not.toBe('none')
  await page.goto('/cours')
  await expect(page.getByText('Bientôt disponible', { exact: true })).toHaveCount(3)
  await expect(page.locator('article').filter({ hasText: 'Lire son patron' }).locator('img')).toHaveCount(1)
  for (const [slug, price] of [['machine', 29], ['tissu', 19], ['patron', 24]]) {
    await page.goto('/cours/' + slug)
    const content = page.locator('main')
    const status = content.getByText('Bientôt disponible', { exact: true })
    await expect(status).toBeVisible()
    await expect(status).toHaveCSS('color', 'rgb(167, 26, 52)')
    await expect(content.locator('a[href^="mailto:"], button')).toHaveCount(0)
    await expect(content).toContainText(price + ' €')
    await expect(page.locator('meta[name=description]')).toHaveAttribute('content', /bientôt disponible/)
  }
})

test('les pages dédiées ont leurs métadonnées et une localisation structurée cohérente', async ({ page, request }) => {
  const pageErrors: string[] = []
  page.on('pageerror', error => pageErrors.push(error.message))
  // Sur une connexion lente, le code des routes peut arriver après le HTML indexable.
  await page.route('**/_next/static/chunks/app/error-*.js', async route => {
    await new Promise(resolve => setTimeout(resolve, 300))
    await route.continue()
  })
  const sitemap = await (await request.get('/sitemap.xml')).text()
  const titles: string[] = []
  const descriptions: string[] = []
  for (const path of paths) {
    await page.goto(path)
    const title = await page.title()
    expect(titles).not.toContain(title)
    titles.push(title)
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /.{50,}/)
    const description = (await page.locator('meta[name="description"]').getAttribute('content'))!
    expect(descriptions, path).not.toContain(description)
    descriptions.push(description)
    const canonical = page.locator('link[rel="canonical"]')
    await expect(canonical).toHaveCount(1)
    const publicUrl = new URL(path, site.origin).href
    expect(new URL((await canonical.getAttribute('href'))!).href).toBe(publicUrl)
    expect(sitemap).toContain(`<loc>${publicUrl}</loc>`)
    const scripts = await page.locator('script[type="application/ld+json"]').allTextContents()
    const organizations = scripts.map(value => JSON.parse(value)).filter(item => item['@type'] === 'Organization')
    expect(organizations, path).toHaveLength(1)
    const [organization] = organizations
    expect(organization.url).toBe(site.origin)
    expect(organization['@id']).toBe(site.origin + '/#association')
    expect(new URL(organization.logo).origin).toBe(site.origin)
    expect(organization.name).toBe('StudioCreatif360 ASBL')
    expect(organization.address.streetAddress).toBe('Rue Sous les Vignes 8, boîte 1')
    expect(organization.address.postalCode).toBe('4101')
    expect(organization.address.addressLocality).toBe('Seraing')
  }
  await page.goto('/localisation')
  const maps = new URL((await page.getByRole('link', { name: 'Préparer mon itinéraire dans Google Maps' }).getAttribute('href'))!)
  expect(maps.hostname).toBe('www.google.com')
  expect(maps.searchParams.get('destination')).toBe('Rue Sous les Vignes 8, 4101 Seraing, Belgique')
  expect(pageErrors).toEqual([])
})
