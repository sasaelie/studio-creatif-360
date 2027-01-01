import { expect, test } from '@playwright/test'

const local = process.env.STUDIO_TEST_ADMIN_LOCAL === '1'
const connections = local ? ['/espace', '/admin'] : ['/espace']
const activations = ['/espace/activer#invite=', '/espace/activer#recovery=']
if (local) activations.push('/admin/activer#invitation=')

test.use({ hasTouch: true })

for (const path of connections) {
  test(path + ' conserve le curseur, la saisie et le formulaire au toucher et au clavier', async ({ page }) => {
    const sent: string[] = []
    page.on('request', request => { if (request.method() === 'POST') sent.push(request.url()) })
    await page.goto(path)
    const main = page.getByRole('main')
    const input = main.getByLabel(path === '/admin' ? 'Mot de passe administrateur' : 'Mot de passe', { exact: true })
    const show = main.getByRole('button', { name: 'Afficher le mot de passe', exact: true })
    const hide = main.getByRole('button', { name: 'Masquer le mot de passe', exact: true })
    await expect(input).toHaveAttribute('type', 'password')
    await expect(input).toHaveAttribute('autocomplete', 'current-password')
    await expect(show).toHaveAttribute('type', 'button')
    await expect(show).toHaveAttribute('aria-controls', (await input.getAttribute('id'))!)
    await input.fill('Atlier-fictif')
    await input.evaluate((el: HTMLInputElement) => el.setSelectionRange(2, 2))
    await show.tap()
    await expect(input).toHaveAttribute('type', 'text')
    await expect(input).toBeFocused()
    await page.keyboard.insertText('e')
    await expect(input).toHaveValue('Atelier-fictif')
    await hide.tap()
    await expect(input).toHaveAttribute('type', 'password')
    await expect(input).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(show).toBeFocused()
    await page.keyboard.press('Space')
    await expect(hide).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(input).toHaveAttribute('type', 'password')
    await expect(input).toHaveValue('Atelier-fictif')
    await show.click()
    await expect(input).toHaveAttribute('type', 'text')
    await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, value: true })
      document.dispatchEvent(new Event('visibilitychange'))
      Reflect.deleteProperty(document, 'hidden')
    })
    await expect(input).toHaveAttribute('type', 'password')
    await expect(input).toHaveValue('Atelier-fictif')
    expect(sent).toEqual([])
  })
}

for (const path of activations) {
  test(path + ' gère séparément le nouveau mot de passe et sa confirmation', async ({ page }) => {
    await page.goto(path + 'exemple-fictif-' + '0'.repeat(32))
    const main = page.getByRole('main')
    const password = main.getByLabel('Nouveau mot de passe', { exact: true })
    const confirmation = main.getByLabel('Confirmez votre mot de passe', { exact: true })
    for (const input of [password, confirmation]) {
      await expect(input).toHaveAttribute('type', 'password')
      await expect(input).toHaveAttribute('autocomplete', 'new-password')
      await expect(input).toHaveAttribute('minlength', '12')
      await expect(input).toHaveAttribute('maxlength', '72')
      await input.fill('Essai-du-Studio')
    }
    await main.getByRole('button', { name: 'Afficher la confirmation du mot de passe' }).click()
    await expect(confirmation).toHaveAttribute('type', 'text')
    await expect(password).toHaveAttribute('type', 'password')
    await main.getByRole('button', { name: 'Afficher le mot de passe', exact: true }).click()
    await main.getByRole('button', { name: 'Masquer la confirmation du mot de passe' }).click()
    await expect(confirmation).toHaveAttribute('type', 'password')
    await expect(password).toHaveAttribute('type', 'text')
    await expect(password).toHaveValue('Essai-du-Studio')
    await expect(confirmation).toHaveValue('Essai-du-Studio')
    await password.evaluate((el: HTMLInputElement) => el.form?.reset())
    await expect(password).toHaveAttribute('type', 'password')
    await confirmation.fill('Essai-du-Studio')
    await main.getByRole('button', { name: 'Afficher la confirmation du mot de passe' }).click()
    await expect(confirmation).toHaveAttribute('type', 'text')
    await page.goto(path + 'autre-lien-fictif-' + '0'.repeat(32))
    await expect(confirmation).toHaveAttribute('type', 'password')
    await expect(confirmation).toHaveValue('')
  })
}
