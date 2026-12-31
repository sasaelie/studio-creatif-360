import { articles } from './articles'
import { courses } from './courses'
import { reservationHref } from './navigation'

export interface DiscoveryCard {
  category: string
  title: string
  href: string
  image: string
  imageAlt: string
}

const availableCards: DiscoveryCard[] = [
  {
    category: 'Ateliers à Seraing',
    title: 'Apprendre en atelier',
    href: reservationHref,
    image: '/atelier/atelier.svg',
    imageAlt: 'Une enfant et la mascotte préparent un motif à coudre.',
  },
  ...courses.map(({ title, href, image, imageAlt }) => ({
    category: 'Cours en ligne', title, href, image, imageAlt,
  })),
  ...articles.map(({ id, carouselTitle, image, imageAlt }) => ({
    category: 'Le blog', title: carouselTitle,
    href: `/blog/${id}`, image, imageAlt,
  })),
]

const openingProject = '/blog/chouchou'
const motifs: Record<string, Pick<DiscoveryCard, 'image' | 'imageAlt'>> = {
  '/cours/machine': { image: '/atelier/machine.svg', imageAlt: 'Machine à coudre rose et crème' },
  [openingProject]: { image: '/atelier/chouchou.svg', imageAlt: 'Chouchou en coton à petites fleurs' },
  '/cours/tissu': { image: '/atelier/tissu.svg', imageAlt: 'Coupons de tissu pliés et rouleau de coton' },
  '/blog/materiel': { image: '/atelier/materiel.svg', imageAlt: 'Ciseaux, bobines et mètre ruban' },
}
const featuredPages = [reservationHref, '/cours/machine', openingProject, '/cours/tissu', '/blog/materiel']

export const discoveryCards = featuredPages.flatMap(function findFeaturedCard(href) {
  const card = availableCards.find(candidate => candidate.href === href)
  if (card) return [{ ...card, ...motifs[href] }]
  console.error('[discovery.ts > findFeaturedCard] Fiche introuvable pour la page reçue :', href)
  return []
})

export const openingCardIndex = Math.max(0, discoveryCards.findIndex(card => card.href === openingProject))
