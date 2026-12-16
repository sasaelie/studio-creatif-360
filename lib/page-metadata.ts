import type { Metadata } from 'next'
import { site } from '@/data/site'

interface PageInfo {
  path: string
  title: string
  description: string
  image?: { src: string; alt: string }
  type?: 'article' | 'website'
}

// Partages et URL canoniques doivent toujours désigner la même page publique, y compris en aperçu.
export function pageMetadata({ path, title, description, image, type = 'website' }: PageInfo): Metadata {
  const url = new URL(path, site.origin).href
  const fullTitle = title + ' | ' + site.name
  const preview = {
    url: new URL(image?.src ?? '/hero-image.jpg', site.origin).href,
    alt: image?.alt ?? 'StudioCreatif360, atelier de couture et création',
  }
  return {
    title: { absolute: fullTitle },
    description,
    alternates: { canonical: url },
    openGraph: {
      type, locale: 'fr_BE', siteName: site.legalName, url, title: fullTitle, description, images: [preview],
    },
    twitter: { card: 'summary', title: fullTitle, description, images: [preview] },
  }
}
