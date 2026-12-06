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
  companyNumber: '1041.458.712',
  publicationDate: '21 août 2026',
} as const

// Le numéro international public peut être renseigné au déploiement.
const configuredNumber = process.env.NEXT_PUBLIC_STUDIO_WHATSAPP_NUMBER?.trim()
const digits = configuredNumber?.replace(/[\s()+.\-]/g, '')
const hasWhatsApp = Boolean(digits && /^[1-9]\d{6,14}$/.test(digits))
if (configuredNumber && !hasWhatsApp) {
  console.error('[site.ts > workshopContact] Numéro WhatsApp international invalide ; valeur reçue :', configuredNumber)
}

export const workshopContact = hasWhatsApp
  ? { href: `https://wa.me/${digits}`, label: 'Poser une question sur WhatsApp' }
  : { href: `mailto:${site.email}`, label: 'Poser une question par e-mail' }
