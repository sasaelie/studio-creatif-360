import Link from 'next/link'
import { CalendarDays, Printer } from 'lucide-react'
import buttons from '@/components/ui/ActionLink.module.css'
import styles from '@/components/ui/ContentList.module.css'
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
  return <ContentPage illustrated backHref="/blog" backLabel="Tous les articles"
    title={<>{article.lead} <em>{article.emphasis}</em></>}
    description={article.introduction}
    visual={<div className={styles.sketch} aria-hidden="true">
      <Illustration src={`/atelier/${article.id}.svg`} alt="" priority />
    </div>}>
    <PageJsonLd section="blog" path={'/blog/' + article.id} title={article.title} description={article.seoDescription} image={article.image} />
    <article className={styles.guide}>
      <div className={styles.instructions}>
        {article.sections.map(section => <section key={section.title}>
          <h2>{section.title}</h2>
          {section.paragraphs?.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
          {section.steps && <ol>{section.steps.map(step => <li key={step}>{step}</li>)}</ol>}
          {section.pattern && <Link href={section.pattern.href} className={buttons.action}>
            <Printer size={18} aria-hidden="true" /> {section.pattern.label}
          </Link>}
        </section>)}
      </div>
      <figure className={styles.reference}>
        <div className={styles.illustration}>
          <Illustration src={article.image} alt={article.imageAlt} sizes="(min-width: 768px) 352px, (min-width: 480px) 400px, 85vw" />
        </div>
        <figcaption>Un guide de <Link href="/notre-mission">{site.legalName}</Link>, atelier de couture à Seraing.</figcaption>
      </figure>
    </article>
    <div className={styles.more}><ReadingLinks links={article.reading} /></div>
    <Link href="/reservation" className={buttons.action}><CalendarDays size={18} aria-hidden="true" /> Voir les séances à Seraing</Link>
  </ContentPage>
}
