export const site = {
  name: 'StudioCreatif360',
  legalName: 'StudioCreatif360 ASBL',
  origin: 'https://studio-creatif-360.vercel.app',
  email: 'contact@studiocreatif360.be',
  address: ['Rue Sous les Vignes 8, boîte 1', '4100 Seraing', 'Belgique'],
  postalCode: '4100',
  city: 'Seraing',
  countryCode: 'BE',
  groupCapacity: 5,
  workshopFee: { child: 20, adult: 30 },
  workshopHours: { child: 2, adult: 3 },
  companyNumber: '1041.458.712',
  publicationDate: '21 août 2026',
} as const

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
