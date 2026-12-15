import { articles } from './articles'
import { courses } from './courses'
import { reservationHref } from './navigation'

interface DiscoveryCard {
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
    image: '/mission-image.jpg',
    imageAlt: 'Fiche du studio sur l’apprentissage de la couture avec une machine Jack',
  },
  ...courses.map(({ title, href, image, imageAlt }) => ({
    category: 'Cours en ligne', title, href, image, imageAlt,
  })),
  ...articles.map(({ id, title, image, imageAlt }) => ({
    category: 'Le blog', title, href: `/blog/${id}`, image, imageAlt,
  })),
]

// L’ordre éditorial alterne les rubriques indépendamment de celui des catalogues.
const featuredPages = [reservationHref, '/cours/tissu', '/blog/chouchou', '/cours/machine', '/blog/materiel']

export const discoveryCards = featuredPages.flatMap(function findFeaturedCard(href) {
  const card = availableCards.find(candidate => candidate.href === href)
  if (card) return [card]
  console.error('[discovery.ts > findFeaturedCard] Fiche introuvable pour la page reçue :', href)
  return []
})
