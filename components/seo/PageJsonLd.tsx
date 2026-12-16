import { site } from '@/data/site'

type DetailPage = {
  path: string
  title: string
} & (
  | { section: 'blog'; description: string; image: string }
  | { section: 'cours' }
)

export default function PageJsonLd(page: DetailPage) {
  const url = new URL(page.path, site.origin).href
  const sectionName = page.section === 'blog' ? 'Blog couture' : 'Cours de couture en ligne'
  const trail = [
    { name: 'Accueil', item: site.origin + '/' },
    { name: sectionName, item: site.origin + '/' + page.section },
    { name: page.title, item: url },
  ]
  const breadcrumb = {
    '@type': 'BreadcrumbList',
    itemListElement: trail.map((entry, index) => ({ '@type': 'ListItem', position: index + 1, ...entry })),
  }
  const organization = { '@type': 'Organization', '@id': site.origin + '/#association', name: site.legalName, url: site.origin }
  const article = page.section === 'blog' && {
    '@type': 'BlogPosting',
    '@id': url + '#article',
    mainEntityOfPage: url,
    url, headline: page.title, description: page.description, inLanguage: 'fr-BE',
    image: new URL(page.image, site.origin).href,
    author: organization, publisher: organization,
  }
  const data = { '@context': 'https://schema.org', '@graph': article ? [breadcrumb, article] : [breadcrumb] }
  // Un texte éditorial contenant une balise fermante doit rester du texte.
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }} />
}
