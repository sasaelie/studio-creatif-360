import { expect, test } from '@playwright/test'
import { articles } from '../data/articles'
import { courses } from '../data/courses'
import { site } from '../data/site'

test('robots.txt annonce le plan du site sur le domaine public du Studio', async ({ request }) => {
  expect(site.origin).toBe('https://www.studiocreatif360.be')
  const robots = await request.get('/robots.txt')
  expect(robots.status()).toBe(200)
  const sitemaps = (await robots.text()).split(/\r?\n/).filter(line => /^Sitemap:/i.test(line))
  expect(sitemaps).toEqual([`Sitemap: ${site.origin}/sitemap.xml`])
})

test('les pages publiques restent lisibles et partageables sans JavaScript', async ({ browser, baseURL, request }) => {
  const page = await browser.newPage({ baseURL, javaScriptEnabled: false })
  try {
    const sitemap = await (await request.get('/sitemap.xml')).text()
    const urls = Array.from(sitemap.matchAll(/<loc>(.*?)<\/loc>/g), match => new URL(match[1]))
    expect(urls.length).toBeGreaterThan(0)
    const paths = new Set(urls.map(url => url.pathname))
    expect(paths.size).toBe(urls.length)
    const images = new Set<string>()
    for (const url of urls) {
      expect(url.origin).toBe(site.origin)
      const response = await page.goto(url.pathname)
      expect(response?.status(), url.pathname).toBe(200)
      expect(response?.headers()['x-robots-tag'] ?? '').not.toContain('noindex')
      await expect(page.locator('meta[name=robots][content*=noindex]')).toHaveCount(0)
      await expect(page.locator('main h1')).toHaveCount(1)
      const og = (property: string) => page.locator(`meta[property="og:${property}"]`).getAttribute('content')
      expect(new URL((await og('url'))!).href).toBe(url.href)
      expect(await og('title')).toBe(await page.title())
      expect(await og('description')).toBe(await page.locator('meta[name=description]').getAttribute('content'))
      const image = new URL((await og('image'))!)
      expect(image.origin).toBe(site.origin)
      images.add(image.pathname)
      const links = await page.locator('a[href^="/"]:not([download])').evaluateAll(items => items.map(el => (el as HTMLAnchorElement).pathname))
      expect(links).toContain('/espace')
      expect(links).not.toContain('/admin')
      for (const path of links) {
        if (path !== '/espace') expect(paths.has(path), url.pathname + ' vers ' + path).toBe(true)
      }
    }
    for (const path of Array.from(images)) {
      const response = await request.get(path)
      expect(response.status(), path).toBe(200)
      expect(response.headers()['content-type']).toMatch(/^image\//)
    }
    for (const path of ['/espace', '/admin', '/essai-tissu']) {
      expect(paths.has(path)).toBe(false)
      await page.goto(path)
      await expect(page.locator('meta[name=robots][content*=noindex]')).toHaveCount(1)
    }
  } finally { await page.close() }
})

test('le patron gratuit se télécharge au format PDF, sans compte ni script', async ({ browser, baseURL, request }) => {
  const page = await browser.newPage({ baseURL, javaScriptEnabled: false })
  try {
    await page.goto('/patron-gratuit')
    const link = page.locator('main a[download]')
    await expect(link).toHaveAttribute('href', '/patron-gratuit/chouchou.pdf')
    const pdf = await request.get((await link.getAttribute('href'))!)
    expect(pdf.status()).toBe(200)
    expect(pdf.headers()['content-type']).toBe('application/pdf')
    expect(pdf.headers()['content-disposition']).toContain('attachment')
    expect((await pdf.body()).subarray(0, 5).toString()).toBe('%PDF-')
    await page.locator('main a[href="/blog/chouchou"]').click()
    await expect(page.locator('main a[href="/patron-gratuit"]').first()).toBeVisible()
  } finally { await page.close() }
})

test('les guides et les cours présentent le bon fil de navigation et des lectures reliées', async ({ page }) => {
  for (const path of [...articles.map(article => '/blog/' + article.id), ...courses.map(course => course.href)]) {
    await page.goto(path)
    const main = page.locator('main')
    const graph = JSON.parse(await main.locator('script[type="application/ld+json"]').innerText())['@graph']
    const title = await main.locator('h1').innerText()
    const section = path.startsWith('/blog/') ? '/blog' : '/cours'
    expect(graph[0]['@type']).toBe('BreadcrumbList')
    expect(graph[0].itemListElement).toEqual(['/', section, path].map((route, index) => ({
      '@type': 'ListItem', name: index === 2 ? title : expect.any(String),
      item: site.origin + route, position: index + 1,
    })))
    await expect(main.locator('a[href="/reservation"]')).toBeVisible()
    if (section === '/blog') {
      expect(graph[1]).toMatchObject({
        '@type': 'BlogPosting', headline: title, mainEntityOfPage: site.origin + path,
        author: { name: site.legalName }, image: await page.locator('meta[property="og:image"]').getAttribute('content'),
      })
      await expect(main.locator('a[href^="/blog/"]').first()).toBeVisible()
      await expect(main.locator('a[href^="/cours/"]').first()).toBeVisible()
      await expect(main.locator('a[href^="https://"]').first()).toBeVisible()
    } else {
      expect(graph).toHaveLength(1)
      await expect(main.getByText('Bientôt disponible', { exact: true })).toBeVisible()
    }
  }
})

test('la navigation entre guides actualise le titre et la canonique, retour compris', async ({ page }) => {
  await page.goto('/blog/chouchou')
  const title = await page.title()
  await page.locator('main a[href="/blog/materiel"]').click()
  await expect(page).toHaveTitle(/matériel de couture/i)
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', site.origin + '/blog/materiel')
  await page.goBack()
  await expect(page).toHaveTitle(title)
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', site.origin + '/blog/chouchou')
  await page.goForward()
  await expect(page.locator('main h1')).toContainText('matériel de couture')
})

test('le logo reste accessible à son ancienne adresse', async ({ request }) => {
  const old = await request.get('/logo-noir.png', { maxRedirects: 0 })
  expect(old.status()).toBe(308)
  expect(old.headers().location).toBe('/logo-noir.jpg')
  const logo = await request.get('/logo-noir.jpg')
  expect(logo.headers()['content-type']).toBe('image/jpeg')
  expect((await logo.body()).subarray(0, 3).toString('hex')).toBe('ffd8ff')
})
