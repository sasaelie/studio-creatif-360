// Le site reconstruit toujours le lien à partir du profil, jamais d’une URL libre.
export function validPaypalHandle(value: unknown): value is string {
  return typeof value === 'string' && /^[a-z0-9]{1,20}$/i.test(value)
}

export function parsePaypalMe(value: string) {
  if (typeof value !== 'string' || value.length > 100 || /[\x00-\x1f\x7f]/.test(value)) return null
  const raw = value.trim()
  const match = /^(?:https:\/\/)?(?:www\.)?paypal\.me\/([a-z0-9]{1,20})\/?$/i.exec(raw)
  return match?.[1] ?? (validPaypalHandle(raw) ? raw : null)
}

export function paypalLink(handle: string, cents?: number) {
  if (!validPaypalHandle(handle)) throw new Error('Profil PayPal.Me invalide.')
  const profile = 'https://paypal.me/' + handle
  if (cents === undefined) return profile
  if (!Number.isInteger(cents) || cents < 1 || cents > 50000) throw new Error('Montant invalide.')
  return profile + '/' + (cents / 100).toFixed(cents % 100 ? 2 : 0) + 'EUR'
}
