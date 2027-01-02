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

test.describe('Inclinaison du téléphone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, reducedMotion: 'no-preference' })

  test('le capteur attend le toucher, se calibre puis cesse de réagir en mouvement réduit', async ({ page }) => {
    await page.addInitScript(() => Object.defineProperty(navigator, 'maxTouchPoints', { value: 0 }))
    await simulerAutorisation(page, 'granted')
    await page.goto(anniversaire)
    const cadre = page.locator(carte)
    const activer = page.getByRole('button', { name: /^Activer l.inclinaison/i })
    await expect(activer).toBeVisible()
    expect(await page.evaluate(() => matchMedia('(pointer: coarse)').matches)).toBe(true)
    expect(await page.evaluate(() => isSecureContext)).toBe(true)
    expect(await page.locator('html').getAttribute('data-demandes')).toBeNull()
    await activer.tap()
    await expect(page.locator('html')).toHaveAttribute('data-demandes', '1')
    await incliner(page, 40, 4)
    await incliner(page, 52, 18)
    await expect.poll(async () => (await inclinaison(cadre)).every(n => Math.abs(n) > .05 && Math.abs(n) <= 1)).toBe(true)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await expect.poll(() => inclinaison(cadre)).toEqual([0, 0])
    await incliner(page, 25, -13)
    await expect(activer).toBeHidden()
    expect(await inclinaison(cadre)).toEqual([0, 0])
  })

  test('après un refus, le défilement garde le relief et la veste ouvre toujours le magazine', async ({ page }) => {
    await simulerAutorisation(page, 'denied')
    await page.goto(projets)
    await page.getByRole('button', { name: /^Activer l.inclinaison/i }).tap()
    await expect(page.locator('html')).toHaveAttribute('data-demandes', '1')
    const veste = page.locator('[data-silhouette]').first()
    const image = veste.locator('img')
    const initial = await aspect(image)
    await page.evaluate(() => scrollTo({ top: 135, behavior: 'instant' }))
    await expect.poll(() => aspect(image)).not.toEqual(initial)
    expect(await inclinaison(veste)).toEqual([0, 0])
    await image.tap()
    await expect(page).toHaveURL(projets + '/kimono')
  })
})
