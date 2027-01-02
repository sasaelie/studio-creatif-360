import { expect, test, type Page } from '@playwright/test'

async function menuLink(page: Page, name: string) {
  const header = page.getByRole('banner')
  const menu = header.getByRole('button', { name: 'Menu', exact: true })
  if (await menu.isVisible()) await menu.click()
  return header.getByRole('link', { name, exact: true })
}

// Retenir la réponse Next, sans modifier la durée des animations ni la page.
async function pauseNavigation(page: Page, path: string, fail = false) {
  let release!: () => void
  const gate = new Promise<void>(resolve => { release = resolve })
  await page.route(url => url.pathname === path, async route => {
    if (route.request().headers().rsc !== '1') return route.continue()
    await gate
    if (fail) return route.fulfill({ status: 503 })
    await route.continue()
  })
  return release
}

test('les silhouettes gardent le fil de chargement et l’accès direct aux projets', async ({ page }) => {
  await page.goto('/ateliers/prives')
  await expect(page.locator('body > header, body > footer')).toHaveCount(0)
  await page.getByRole('link', { name: 'Aller au contenu' }).press('Enter')
  await page.keyboard.press('Tab')
  await expect(page.getByRole('link', { name: /La veste kimono/ })).toBeFocused()
  const release = await pauseNavigation(page, '/espace')
  try {
    await page.getByRole('link', { name: 'Mon espace', exact: true }).press('Enter')
    const thread = page.getByRole('main').getByRole('status')
    await expect(thread).toHaveText('Chargement…')
    await expect(thread).toBeInViewport()
  } finally { release() }
  await expect(page).toHaveURL(/\/espace$/)
  await expect(page.locator('body > header')).toBeVisible()
  await expect(page.locator('body > footer')).toBeAttached()
})

test('un seul fil accompagne la navigation lente, puis disparaît à l’arrivée et au retour', async ({ page }) => {
  await page.goto('/blog')
  const thread = page.getByRole('banner').getByRole('status')
  await expect(thread).toHaveText('')
  await expect(thread).toHaveCSS('opacity', '0')
  await thread.evaluate(el => {
    window.addEventListener('studio:navigation', () => performance.mark('depart-fil'), { once: true })
    const observer = new MutationObserver(() => {
      performance.mark('apparition-fil')
      observer.disconnect()
    })
    observer.observe(el, { attributes: true, attributeFilter: ['data-loading'] })
  })
  const release = await pauseNavigation(page, '/espace')
  try {
    const link = await menuLink(page, 'Mon espace')
    await link.press('Enter')
    await expect(thread).toHaveText('Chargement…')
    await expect(thread).toHaveCSS('opacity', '1')
    await expect(thread).toHaveCSS('pointer-events', 'none')
    expect(await page.evaluate(() => performance.measure('attente', 'depart-fil', 'apparition-fil').duration)).toBeGreaterThanOrEqual(195)
    expect(await thread.evaluate(el => el.getAnimations({ subtree: true }).length)).toBe(0)
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await expect.poll(() => thread.evaluate(el => el.getAnimations({ subtree: true }).length)).toBeGreaterThan(0)
  } finally { release() }
  await expect(page).toHaveURL(/\/espace$/)
  await expect(thread).toHaveCSS('opacity', '0')
  await page.goBack()
  await expect(page).toHaveURL(/\/blog$/)
  await expect(thread).toHaveCSS('opacity', '0')
})

test('le fil ne bloque pas un autre choix et suit le dernier lien activé', async ({ page }) => {
  await page.goto('/blog')
  const thread = page.getByRole('banner').getByRole('status')
  const release = await pauseNavigation(page, '/espace')
  try {
    await (await menuLink(page, 'Mon espace')).click()
    await expect(thread).toHaveText('Chargement…')
    await (await menuLink(page, 'Réserver')).click()
    await expect(page).toHaveURL(/\/reservation$/)
    await expect(thread).toHaveCSS('opacity', '0')
  } finally { release() }
})

test('le fil disparaît aussi après une erreur de chargement Next', async ({ page }) => {
  await page.goto('/blog')
  const thread = page.getByRole('banner').getByRole('status')
  const release = await pauseNavigation(page, '/espace', true)
  try {
    await (await menuLink(page, 'Mon espace')).click()
    await expect(thread).toHaveText('Chargement…')
  } finally { release() }
  await expect(page).toHaveURL(/\/espace$/)
  await expect(thread).toHaveCSS('opacity', '0')
})

test('un appui annulé réagit tout de suite sans lancer de chargement', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/blog')
  const header = page.getByRole('banner')
  const logo = header.getByRole('link', { name: /accueil/i })
  await logo.hover()
  await page.mouse.down()
  try {
    await expect(logo).toHaveCSS('scale', '0.97')
    await expect(header.getByRole('status')).toHaveText('')
    await page.mouse.move(0, 0)
  } finally { await page.mouse.up() }
  await expect(logo).toHaveCSS('scale', 'none')
  await expect(page).toHaveURL(/\/blog$/)
  await expect(header.getByRole('status')).toHaveText('')
})
