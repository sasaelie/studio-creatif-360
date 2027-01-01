export type BankDetails = { beneficiary: string; iban: string }

export function formatIban(raw: string) {
  return raw.replace(/(.{4})(?=.)/g, '$1 ')
}

// ISO 13616. Garder les chiffres sous forme de texte, y compris les zéros initiaux.
function validIban(iban: string) {
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(iban)) return false
  const check = Number(iban.slice(2, 4))
  if (check < 2 || check > 98) return false
  if (iban.startsWith('BE')) {
    if (!/^BE\d{14}$/.test(iban)) return false
    const national = Number(iban.slice(4, 14))
    if (!national || (national % 97 || 97) !== Number(iban.slice(14))) return false
  }
  let remainder = 0
  for (const char of iban.slice(4) + iban.slice(0, 4)) {
    const digit = parseInt(char, 36)
    remainder = (remainder * (digit < 10 ? 10 : 100) + digit) % 97
  }
  return remainder === 1
}

const invisible = new RegExp('[\\p{C}\\p{Zl}\\p{Zp}<>]', 'u')
const letterOrNumber = new RegExp('[\\p{L}\\p{N}]', 'u')

export function validateBank(input: BankDetails): BankDetails | null {
  if (typeof input?.beneficiary !== 'string' || typeof input.iban !== 'string' ||
      input.beneficiary.length > 100 || input.iban.length > 64 ||
      invisible.test(input.beneficiary) ||
      /[^A-Za-z0-9 \u00a0\u202f]/.test(input.iban)) return null
  const beneficiary = input.beneficiary.normalize('NFC').trim().replace(/ +/g, ' ')
  const iban = input.iban.replace(/\s/g, '').toUpperCase()
  return letterOrNumber.test(beneficiary) && validIban(iban) ? { beneficiary, iban } : null
}
