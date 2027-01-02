import { expect, test, type Locator, type Page } from '@playwright/test'

const anniversaire = '/ateliers/anniversaire'
const projets = '/ateliers/prives'
const carte = '[data-relief="carte"]'

function inclinaison(cadre: Locator) {
  return cadre.evaluate(node => ['x', 'y'].map(axe =>
    Number(getComputedStyle(node).getPropertyValue('--inclinaison-' + axe))))
}

function aspect(calque: Locator) {
  return calque.evaluate(node => {
    const { transform, translate, rotate, filter, backgroundImage, backgroundPosition, maskPosition } = getComputedStyle(node)
    return { transform, translate, rotate, filter, backgroundImage, backgroundPosition, maskPosition }
  })
}

test.describe('Relief à la souris', () => {
  test.use({ viewport: { width: 1440, height: 900 }, reducedMotion: 'no-preference', hasTouch: false })

  test('le reflet suit la souris puis revient au repos sans déplacer le cadre', async ({ page }) => {
    await page.goto(anniversaire)
    await page.evaluate(() => document.fonts.ready)
    const cadre = page.locator(carte)
    const reflet = cadre.locator('[data-reflet]').first()
    const boite = (await cadre.boundingBox())!
    const depart = await aspect(reflet)
    await expect.poll(async () => {
      await page.mouse.move(boite.x + boite.width * .78, boite.y + boite.height * .25)
      return (await inclinaison(cadre))[0]
    }).toBeGreaterThan(.05)
    await expect.poll(() => aspect(reflet)).not.toEqual(depart)
    expect(await cadre.boundingBox()).toEqual(boite)
    await page.mouse.move(0, 0)
    await expect.poll(() => inclinaison(cadre)).toEqual([0, 0])
  })

  test('la veste réagit sur la planche puis en couverture, sans défiler', async ({ page }) => {
    await page.goto(projets)
    await page.evaluate(() => document.fonts.ready)
    const veste = page.locator('[data-silhouette]').first()
    const cadre = (await veste.boundingBox())!
    const survol = async (position: number) => {
      await page.mouse.move(cadre.x + cadre.width * position, cadre.y + cadre.height * .5)
      return (await inclinaison(veste))[0]
    }
    await expect.poll(() => survol(.2)).toBeLessThan(-.05)
    const gauche = await aspect(veste.locator('img'))
    await expect.poll(() => survol(.8)).toBeGreaterThan(.05)
    await expect.poll(() => aspect(veste.locator('img'))).not.toEqual(gauche)
    await veste.click()
    await expect(page).toHaveURL(projets + '/kimono')
    const image = page.locator('[data-model] img')
    const boite = (await image.boundingBox())!
    const initial = await aspect(image)
    await expect.poll(async () => {
      await page.mouse.move(boite.x + boite.width * .65, boite.y + boite.height * .5)
      return aspect(image)
    }).not.toEqual(initial)
    expect(await page.evaluate(() => scrollY)).toBe(0)
  })
})

async function simulerAutorisation(page: Page, reponse: 'granted' | 'denied') {
  await page.addInitScript(resultat => {
    Object.defineProperty(DeviceOrientationEvent, 'requestPermission', {
      value: () => {
        const data = document.documentElement.dataset
        data.demandes = String(Number(data.demandes || 0) + 1)
        return Promise.resolve(resultat)
      },
    })
  }, reponse)
}

function incliner(page: Page, beta: number, gamma: number) {
  return page.evaluate(valeurs => {
    dispatchEvent(new DeviceOrientationEvent('deviceorientation', valeurs))
  }, { beta, gamma })
}

const commande = (page: Page) => page.getByRole('button', { name: /inclinaison/i })

async function verifierCapteur(page: Page, cadre: Locator, calque: Locator) {
  const initial = await aspect(calque)
  await incliner(page, 40, 4)
  await incliner(page, 52, 18)
  await expect.poll(async () => (await inclinaison(cadre)).every(n => Math.abs(n) > .05 && Math.abs(n) <= 1)).toBe(true)
  await expect.poll(() => aspect(calque)).not.toEqual(initial)
  await expect(commande(page)).toHaveCount(0)
}

test.describe('Inclinaison du téléphone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, reducedMotion: 'no-preference' })

  test('les mesures disponibles suffisent dès l’ouverture, après rechargement et en couverture', async ({ page }) => {
    await simulerAutorisation(page, 'granted')
    await page.clock.install()
    const aucuneDemande = async () => {
      await page.clock.fastForward(2500)
      await expect(commande(page)).toHaveCount(0)
      expect(await page.locator('html').getAttribute('data-demandes')).toBeNull()
    }
    await page.goto(anniversaire)
    const cadre = page.locator(carte)
    await expect(cadre).toHaveAttribute('style', /--reflet-page/)
    await verifierCapteur(page, cadre, cadre.locator('[data-reflet]'))
    await aucuneDemande()

    await page.goto(projets)
    const veste = page.locator('[data-silhouette]').first()
    for (const recharger of [false, true]) {
      if (recharger) await page.reload()
      await expect(veste).toHaveAttribute('style', /--position/)
      await verifierCapteur(page, veste, veste.locator('img'))
      await aucuneDemande()
    }
    await veste.locator('img').tap()
    await expect(page).toHaveURL(projets + '/kimono')
    await expect(page.locator('[data-model]')).toHaveAttribute('style', /perspective/)
    await verifierCapteur(page, page.locator('[data-cover]'), page.locator('[data-model] img'))
    await aucuneDemande()
  })

  test('sans méthode de permission le téléphone anime directement la carte', async ({ page }) => {
    await page.addInitScript(() => Object.defineProperty(DeviceOrientationEvent, 'requestPermission', { value: undefined }))
    await page.goto(anniversaire)
    const cadre = page.locator(carte)
    await expect(cadre).toHaveAttribute('style', /--reflet-page/)
    await verifierCapteur(page, cadre, cadre.locator('[data-reflet]'))
  })

  test('une mesure tardive à plat suffit et le capteur se recale au retour sur la page', async ({ page }) => {
    await simulerAutorisation(page, 'granted')
    await page.goto(anniversaire)
    const cadre = page.locator(carte)
    await expect(cadre).toHaveAttribute('style', /--reflet-page/)
    await page.evaluate(() => dispatchEvent(new DeviceOrientationEvent('deviceorientation')))
    await expect(commande(page)).toBeVisible()
    await incliner(page, 0, 0)
    await expect(commande(page)).toHaveCount(0)
    await incliner(page, 0, 12)
    await expect.poll(async () => (await inclinaison(cadre))[0]).toBeGreaterThan(.5)

    await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { value: true, configurable: true })
      document.dispatchEvent(new Event('visibilitychange'))
      Reflect.deleteProperty(document, 'hidden')
      document.dispatchEvent(new Event('visibilitychange'))
    })
    await incliner(page, 40, 4)
    await expect.poll(() => inclinaison(cadre)).toEqual([0, 0])
    await incliner(page, 40, -8)
    await expect.poll(async () => (await inclinaison(cadre))[0]).toBeLessThan(-.5)
    await page.evaluate(() => dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })))
    await expect.poll(() => inclinaison(cadre)).toEqual([0, 0])
    await verifierCapteur(page, cadre, cadre.locator('[data-reflet]'))
    expect(await page.locator('html').getAttribute('data-demandes')).toBeNull()
  })

  test('sans mesure, seul un toucher demande l’autorisation, puis la réduction des animations arrête le mouvement', async ({ page }) => {
    await page.addInitScript(() => Object.defineProperty(navigator, 'maxTouchPoints', { value: 0 }))
    await simulerAutorisation(page, 'granted')
    await page.goto(anniversaire)
    const cadre = page.locator(carte)
    const activer = page.getByRole('button', { name: /^Activer l.inclinaison/i })
    await expect(cadre).toHaveAttribute('style', /--reflet-page/)
    await expect(commande(page)).toHaveCount(0)
    await expect(activer).toBeVisible()
    expect(await page.evaluate(() => matchMedia('(pointer: coarse)').matches)).toBe(true)
    expect(await page.evaluate(() => isSecureContext)).toBe(true)
    expect(await page.locator('html').getAttribute('data-demandes')).toBeNull()
    await activer.tap()
    await expect(page.locator('html')).toHaveAttribute('data-demandes', '1')
    await expect(commande(page)).toHaveCount(0)
    await verifierCapteur(page, cadre, cadre.locator('[data-reflet]'))
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await expect.poll(() => inclinaison(cadre)).toEqual([0, 0])
    await incliner(page, 25, -13)
    await expect(activer).toBeHidden()
    expect(await inclinaison(cadre)).toEqual([0, 0])
  })

  test('après un refus, le défilement garde le relief et la veste ouvre toujours le magazine', async ({ page }) => {
    await simulerAutorisation(page, 'denied')
    await page.clock.install()
    await page.goto(projets)
    await page.getByRole('button', { name: /^Activer l.inclinaison/i }).tap()
    await expect(page.locator('html')).toHaveAttribute('data-demandes', '1')
    await expect(commande(page)).toHaveCount(0)
    const veste = page.locator('[data-silhouette]').first()
    const image = veste.locator('img')
    const initial = await aspect(image)
    await page.evaluate(() => scrollTo({ top: 135, behavior: 'instant' }))
    await expect.poll(() => aspect(image)).not.toEqual(initial)
    expect(await inclinaison(veste)).toEqual([0, 0])
    await image.tap()
    await expect(page).toHaveURL(projets + '/kimono')
    await page.reload()
    await expect(page.locator('[data-model]')).toHaveAttribute('style', /perspective/)
    await page.clock.fastForward(2500)
    await expect(commande(page)).toHaveCount(0)
    expect(await page.locator('html').getAttribute('data-demandes')).toBeNull()
  })
})
