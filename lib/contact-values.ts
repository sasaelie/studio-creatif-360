export interface ContactValues {
  email: string
  whatsapp: string
  note: string
}

export interface ContactRecord extends ContactValues {
  revision: string | null
}

type ContactValidation = { ok: true; value: ContactValues } | { ok: false; message: string }

export function validateContactValues(input: unknown): ContactValidation {
  if (!input || typeof input !== 'object' ||
      !('email' in input) || typeof input.email !== 'string' ||
      !('whatsapp' in input) || typeof input.whatsapp !== 'string' ||
      !('note' in input) || typeof input.note !== 'string') {
    return { ok: false, message: 'Les champs e-mail, WhatsApp et note doivent être des textes.' }
  }

  const email = input.email.trim()
  const [local, domain, extra] = email.split('@')
  const localPart = /^[a-z0-9_'+-]+(?:\.[a-z0-9_'+-]+)*$/i
  const domainPart = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i
  if (!domain || extra !== undefined || email.length > 254 || local.length > 64 ||
      !localPart.test(local) || !domainPart.test(domain)) {
    return { ok: false, message: 'Saisissez une adresse e-mail complète, par exemple contact@exemple.be.' }
  }

  const phone = input.whatsapp.trim()
  const formattedPhone = phone.replace(/\((\d+)\)/g, '$1')
  // En Belgique, le zéro national disparaît après +32, même lorsqu’il est écrit entre parenthèses.
  const digits = formattedPhone.replace(/[+ .-]/g, '').replace(/^320/, '32')
  const numberFormat = digits.startsWith('32') ? /^32[1-9]\d{7,8}$/ : /^[1-9]\d{6,14}$/
  if (phone && (phone.length > 64 || !/^\+?[1-9]\d*(?:[ .-]\d+)*$/.test(formattedPhone) ||
      !numberFormat.test(digits))) {
    return { ok: false, message: 'Saisissez le numéro WhatsApp avec son indicatif international, par exemple +32 475 12 34 56.' }
  }

  const note = input.note.trim()
  if (note.length > 160) return { ok: false, message: 'La note publique peut contenir 160 caractères maximum.' }
  return { ok: true, value: { email: local + '@' + domain.toLowerCase(), whatsapp: digits, note } }
}
