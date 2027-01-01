import { validRequest } from './ticket'

// Vérifier le texte brut avant de retirer les espaces, y compris en début et fin de champ.
function field(data: FormData, key: string, limit: number) {
  const values = data.getAll(key)
  const value = values[0]
  if (values.length !== 1 || typeof value !== 'string' || value.length > limit ||
      /[\x00-\x1f\x7f-\x9f\u2028\u2029]/.test(value)) return ''
  return value
}

function name(data: FormData, key: string, limit: number) {
  return field(data, key, limit).trim().replace(/\s+/g, ' ')
}

export function validEmail(address: string) {
  if (address.length > 254 || !address.length) return false
  const [local, domain, extra] = address.split('@')
  if (!domain || extra !== undefined || local.length > 64 || local.startsWith('.') ||
      local.endsWith('.') || local.includes('..') || !/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+$/i.test(local)) return false
  const parts = domain.split('.')
  return parts.length >= 2 && parts.every(part => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(part))
}

export function readRegistrationInput(data: FormData) {
  // Aucun fichier ne doit transiter par le formulaire de coordonnées.
  if (!(data instanceof FormData) || Array.from(data.values()).some(value => typeof value !== 'string')) return null
  const request = field(data, 'request', 36)
  const first = name(data, 'first', 100)
  const last = name(data, 'last', 100)
  const email = field(data, 'email', 254).trim().toLowerCase()
  const audience = field(data, 'minor', 3)
  const privacy = field(data, 'privacy', 3) === 'yes'
  if (!validRequest(request) || !first || !last || !validEmail(email) || !privacy ||
      (audience !== 'yes' && audience !== 'no')) return null

  const minor = audience === 'yes'
  const guardian = minor ? name(data, 'guardian', 200) : null
  const parental = minor && field(data, 'parental', 3) === 'yes'
  if (minor && (!guardian || guardian.length < 2 || !parental)) return null
  if (!minor && (data.has('guardian') || data.has('parental'))) return null
  return { request, first, last, email, minor, guardian, parental, privacy }
}
