import { test, expect } from '@playwright/test'
import { addDays } from '../lib/series'
import { groupActivities } from '../lib/calendar-dates'
import { readCourseDetails } from '../lib/course-details'
import type { Workshop } from '../lib/workshop-types'

test('les rubriques absentes restent intactes, les doublons, fichiers et contrôles sont refusés', () => {
  const data = new FormData()
  expect(readCourseDetails(data)).toEqual({})
  data.set('description', '  Assemblage\r\nFinitions  ')
  data.set('materials', ' ')
  expect(readCourseDetails(data)).toEqual({ description: 'Assemblage\nFinitions', materials: '' })
  data.append('materials', 'Fil')
  expect(readCourseDetails(data)).toBeNull()
  for (const value of ['Fil\tbleu', '\0', 'a'.repeat(1001), new File(['texte'], 'fiche.txt')]) {
    data.set('materials', value)
    expect(readCourseDetails(data)).toBeNull()
  }
  data.set('materials', '🧵'.repeat(1000))
  expect(readCourseDetails(data)?.materials).toBe('🧵'.repeat(1000))
  data.set('description', 'a'.repeat(2001))
  expect(readCourseDetails(data)).toBeNull()
})

test('les dates d’un même cours sont regroupées, les fiches et tarifs distincts restent séparés', () => {
  const session: Workshop = { id: '1', title: 'Broderie', audience: 'adultes', starts_at: '2027-01-03T10:00:00Z',
    price_cents: 3200, minutes: 90, capacity: 4, remaining: 3 }
  const groups = groupActivities([session, { ...session, id: '2', materials: '', starts_at: '2027-01-10T10:00:00Z' },
    { ...session, id: '3', price_cents: 4400 }, { ...session, id: '4', description: 'Points avancés' },
    { ...session, id: '5', materials: 'Fil' }], '2027-01-01')
  expect(groups.map(group => group.sessions.map(slot => slot.id))).toEqual([['1', '2'], ['3'], ['4'], ['5']])
})

if (process.env.STUDIO_DEMO === '1') {
  test('la fiche créée apparaît côté participant avec son tarif et ses rubriques, sans HTML interprété', async ({ page }) => {
    await page.goto('/reservation?vue=organiser')
    const agenda = page.locator('[data-agenda]')
    const date = addDays((await agenda.locator('[data-day]').first().getAttribute('data-day'))!, 35)
    await agenda.getByRole('button', { name: 'Créer un atelier' }).click()
    const form = page.locator('#nouvelle')
    const title = 'Jupe portefeuille'
    const description = 'Ajuster le patron.\nAssembler les pans et poser les liens.'
    const materials = 'Tissu <coton>\nFil assorti'
    await form.getByLabel('Intitulé du cours').fill(title)
    await expect(form.locator('[name=price]')).toHaveValue('')
    await form.getByLabel('Description').fill(description)
    await form.getByLabel('Matériel nécessaire').fill(materials)
    await form.locator('[name=date]').fill(date)
    await form.locator('[name=price]').fill('47,50')
    await form.getByRole('button', { name: 'Publier la séance' }).click()
    await expect(agenda.locator('[data-workshop]')).toContainText(title)
    await page.getByRole('button', { name: 'Participants', exact: true }).click()
    const calendar = page.locator('[data-calendar]')
    const selected = calendar.getByRole('button', { name: /Jupe portefeuille/ })
    await expect(selected).toContainText(/47,50\s*€/)
    await expect(selected).toHaveAttribute('aria-pressed', 'true')
    const details = calendar.locator('[data-course-details]')
    await expect(details.locator('dt')).toHaveText(['Description', 'Matériel nécessaire'])
    await expect(details.locator('dd')).toHaveText([description, materials])
    await expect(details.locator('coton')).toHaveCount(0)
    await calendar.locator('[data-date="' + date + '"]').click()
    await expect(calendar.locator('[data-session]')).toContainText(/47,50\s*€/)
    await calendar.getByRole('button', { name: /Enfants.*Atelier de couture/ }).click()
    await expect(details).not.toContainText(description)
    await expect(details).toContainText('machine à coudre')
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1)
  })
}
