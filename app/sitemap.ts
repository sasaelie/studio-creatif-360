import type { MetadataRoute } from 'next'
import { site } from '@/data/site'
import { courses } from '@/data/courses'
import { articles } from '@/data/articles'
import { projets } from '@/data/ateliers-prives'

export default function sitemap(): MetadataRoute.Sitemap {
  const magazines = projets.flatMap(projet => projet.magazine ? [projet.magazine] : [])
  const paths = ['/', '/ateliers', '/ateliers/couture', '/ateliers/anniversaire', '/ateliers/prives', ...magazines, '/notre-mission', '/localisation', '/reservation', '/cours', '/blog', '/patron-gratuit', '/mentions-legales', '/rgpd', ...courses.map(course => course.href), ...articles.map(article => '/blog/' + article.id)]
  return paths.map(path => ({ url: site.origin + path }))
}
