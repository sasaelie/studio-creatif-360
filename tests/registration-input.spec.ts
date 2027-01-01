import { expect, test } from '@playwright/test'
import { demoParticipant } from '../lib/demo-bookings'
import { readRegistrationInput } from '../lib/registration-input'

const request = 'b119502a-5276-404b-b0c8-770b06dca96c'

function registration(child = false) {
  const form = new FormData()
  form.set('request', request)
  form.set('first', '  نور  الهدى  ')
  form.set('last', '  D’Angelo-王  ')
  form.set('email', '  NOUR+atelier@Example.TEST  ')
  form.set('privacy', 'yes')
  form.set('minor', child ? 'yes' : 'no')
  if (child) {
    form.set('guardian', '  李  小龍  ')
    form.set('parental', 'yes')
  }
  return form
}

function rejected(form: FormData) {
  expect(readRegistrationInput(form)).toBeNull()
  expect(demoParticipant(form, 'virement')).toBeNull()
}

test('les noms multilingues et les consentements sont identiques en démo et à la validation serveur', () => {
  for (const child of [false, true]) {
    const form = registration(child)
    const guardian = child ? '李 小龍' : null
    const first = 'نور الهدى'
    const last = 'D’Angelo-王'
    const email = 'nour+atelier@example.test'
    expect(readRegistrationInput(form)).toEqual({ first, last, email, request, minor: child, guardian, parental: child, privacy: true })
    expect(demoParticipant(form, 'paypal')).toMatchObject({
      id: request, first_name: first, last_name: last, email, guardian, payment: 'paypal',
    })
  }
})

test('chaque champ attendu est un texte unique sans caractère de contrôle', () => {
  const unexpected = registration()
  unexpected.set('justificatif', new File(['texte'], 'essai.txt'))
  rejected(unexpected)
  for (const key of Array.from(registration(true).keys())) {
    const form = registration(true)
    const value = String(form.get(key))
    form.delete(key)
    rejected(form)
    form.set(key, '')
    rejected(form)
    form.set(key, new File(['texte'], 'essai.txt'))
    rejected(form)
    form.set(key, value)
    form.append(key, value)
    rejected(form)
    for (const control of ['\n', '\r', '\u0000', '\u007f', '\u0085', '\u2028']) {
      form.set(key, value + control)
      rejected(form)
    }
  }
})

test('les longueurs du formulaire et celles de la validation concordent', () => {
  const email = 'a'.repeat(64) + '@' + ['b'.repeat(63), 'c'.repeat(63), 'd'.repeat(61)].join('.')
  expect(email).toHaveLength(254)
  for (const [key, value] of Object.entries({ first: 'ō'.repeat(100), last: '京'.repeat(100), guardian: 'خ'.repeat(200), email })) {
    const form = registration(true)
    form.set(key, value)
    expect(readRegistrationInput(form)).not.toBeNull()
    form.set(key, value + 'x')
    rejected(form)
  }
})

test('une autorisation ambiguë, une identité vide ou un identifiant erroné bloquent la demande', () => {
  const invalid = {
    minor: ['0', 'true', 'NO', 'no '], privacy: ['no', '1'], parental: ['no', 'y'],
    guardian: ['a', '  '], first: ['  '], last: ['   '],
    request: ['essai', request + '0', request.replace('-404b-', '-304b-')],
  }
  for (const [key, values] of Object.entries(invalid)) {
    for (const value of values) {
      const form = registration(true)
      form.set(key, value)
      rejected(form)
    }
  }
  for (const key of ['guardian', 'parental']) {
    const adult = registration()
    adult.set(key, 'yes')
    rejected(adult)
  }
})

test('les adresses sans domaine complet ou avec des composants invalides sont refusées', () => {
  const form = registration()
  for (const email of ['a@b', 'a@@b.test', '@b.test', 'a..b@b.test', 'a@b..test', 'a@-b.test', 'a@b-.test',
    '.a@b.test', 'a.@b.test', 'a b@b.test', 'a'.repeat(65) + '@b.test', 'a@' + 'b'.repeat(64) + '.test']) {
    form.set('email', email)
    rejected(form)
  }
})
