import Link from 'next/link'
import { CalendarDays } from 'lucide-react'
import buttons from '@/components/ui/ActionLink.module.css'
import { notFound } from 'next/navigation'
import ContentPage from '@/components/ui/ContentPage'
import Illustration from '@/components/ui/Illustration'
import { articles } from '@/data/articles'
import { site } from '@/data/site'
import ReadingLinks from '@/components/ui/ReadingLinks'
import PageJsonLd from '@/components/seo/PageJsonLd'
import { pageMetadata } from '@/lib/page-metadata'

type Props = { params: Promise<{ slug: string }> }

export function generateStaticParams() { return articles.map(article => ({ slug: article.id })) }

export async function generateMetadata({ params }: Props) {
  const { slug } = await params
  const article = articles.find(item => item.id === slug)
  if (!article) notFound()
  return pageMetadata({
    path: '/blog/' + article.id, title: article.title, description: article.seoDescription,
    image: { src: article.image, alt: article.imageAlt }, type: 'article',
  })
}

export default async function ArticlePage({ params }: Props) {
  const { slug } = await params
  const article = articles.find(item => item.id === slug)
  if (!article) notFound()
  return <ContentPage illustrated title={article.title} description={article.excerpt} backHref="/blog" backLabel="Tous les articles">
    <PageJsonLd section="blog" path={'/blog/' + article.id} title={article.title} description={article.seoDescription} image={article.image} />
    <p>Un guide de <Link href="/notre-mission">{site.legalName}</Link>, atelier de couture à Seraing.</p>
    {article.sections.map(section => <section key={section.title}>
      <h2>{section.title}</h2>
      {section.paragraphs?.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
      {section.steps ? <ol>{section.steps.map(step => <li key={step}>{step}</li>)}</ol> : null}
    </section>)}
    <figure><Illustration src={article.image} alt={article.imageAlt} large /></figure>
    <ReadingLinks links={article.reading} />
    <Link href="/reservation" className={buttons.action}><CalendarDays size={18} aria-hidden="true" /> Découvrir les ateliers à Seraing</Link>
  </ContentPage>
}
