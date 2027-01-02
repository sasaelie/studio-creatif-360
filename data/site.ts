const postalCode = '4101'
const city = 'Seraing'

export const site = {
  name: 'StudioCreatif360',
  legalName: 'StudioCreatif360 ASBL',
  origin: 'https://www.studiocreatif360.be',
  email: 'contact@studiocreatif360.be',
  address: ['Rue Sous les Vignes 8, boîte 1', `${postalCode} ${city}`, 'Belgique'],
  postalCode,
  city,
  countryCode: 'BE',
  groupCapacity: 5,
  beginnerTitle: 'Atelier de couture pour débutants',
  workshopFee: { child: 20, adult: 30 },
  workshopHours: { child: 2, adult: 3 },
  companyNumber: '1041.458.712',
  publicationDate: '21 août 2026',
} as const

export const firstSewingLesson = 'Vous débutez en couture ? Pour votre premier cours, vous n’avez rien à apporter. Le Studio met tout le matériel à votre disposition, y compris une machine à coudre.'

export function getEmailHref(email: string, subject?: string) {
  // Un « ? » ou un « # » dans la partie locale appartient à l’adresse.
  const recipient = encodeURIComponent(email).replace(/%40/g, '@')
  return `mailto:${recipient}${subject ? `?subject=${encodeURIComponent(subject)}` : ''}`
}

export function getWorkshopContact({ email, whatsapp }: { email: string; whatsapp: string }) {
  return whatsapp
    ? { href: `https://wa.me/${whatsapp}`, label: 'Poser une question sur WhatsApp' }
    : { href: getEmailHref(email), label: 'Poser une question par e-mail' }
}
