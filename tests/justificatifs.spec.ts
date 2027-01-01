import { expect, test } from '@playwright/test'
import { canApproveTransfer, confirmed, defaultLimits, transition, type Operation } from '../lib/demo-payment'
import { prepareProof } from '../lib/demo-proof'
import { submitted, type Participant } from '../lib/organiser'
import type { Workshop } from '../lib/workshop-types'

const slot: Workshop = {
  id: 'mercredi', title: 'Couture', audience: 'adultes', starts_at: '2031-02-05T14:00:00Z',
  capacity: 5, remaining: 0, minutes: 120, price_cents: 3000, payments: ['virement'],
}
const person: Participant = {
  id: '45a7c944-6e77-46f2-a4f5-c86d0d0537de', first_name: 'Lou', last_name: 'Exemple',
  email: 'lou@example.test', guardian: null, phone: '', payment: 'virement', paid: false,
  simulated: true, stage: 'checkout', expiresAt: 60_000,
}

test('sans justificatif vérifié, aucun envoi, règlement ou QR pour la demande', () => {
  const file = new File(['texte'], 'essai.png', { type: 'image/png' })
  expect(submitted(person)).toBe(false)
  for (const proof of [undefined, { kind: 'sample' }, { kind: 'image', file }] as const) {
    const upload = { type: 'upload', proof } as Operation
    for (const stage of ['checkout', 'requested', 'proof'] as const) {
      const current = { ...person, stage, proof }
      expect(canApproveTransfer(current)).toBe(false)
      expect(confirmed(current, slot.price_cents)).toBe(false)
      for (const action of [upload, { type: 'paid' }, { type: 'send' }] as const) {
        expect(transition(current, slot, action, defaultLimits, 1_000)).toBeNull()
      }
    }
  }
})

test('la date limite s’applique aussi à une pièce jointe encore en cours de vérification', () => {
  const upload = { type: 'upload', proof: { kind: 'image', file: new File([], 'vide.png') } } as const
  expect(transition(person, slot, upload, defaultLimits, 60_000)).toMatchObject({ status: 'expired' })
})

test('les dimensions excessives sont refusées avant le décodage de l’image', async () => {
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64')
  for (const [width, height] of [[8193, 10], [10, 8193], [6000, 5000]]) {
    png.writeUInt32BE(width, 16)
    png.writeUInt32BE(height, 20)
    const result = await prepareProof(new File([png], 'grand.png', { type: 'image/png' }), person.id)
    expect(result).toMatchObject({ error: expect.stringContaining('mégapixels') })
  }
})
