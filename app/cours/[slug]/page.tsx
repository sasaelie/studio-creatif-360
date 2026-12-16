import { notFound } from 'next/navigation'
import Link from 'next/link'
import { pageMetadata } from '@/lib/page-metadata'
import PageJsonLd from '@/components/seo/PageJsonLd'
import ReadingLinks from '@/components/ui/ReadingLinks'
import ContentPage from '@/components/ui/ContentPage'
import Illustration from '@/components/ui/Illustration'
import { courses } from '@/data/courses'
import styles from '../Availability.module.css'

type Props = { params: Promise<{ slug: string }> }

export function generateStaticParams() { return courses.map(course => ({ slug: course.id })) }

export async function generateMetadata({ params }: Props) {
  const { slug } = await params
  const course = courses.find(item => item.id === slug)
  if (!course) notFound()
  return pageMetadata({
    path: course.href, title: course.seoTitle, description: course.seoDescription,
    image: { src: course.image, alt: course.imageAlt },
  })
}

export default async function CoursePage({ params }: Props) {
  const { slug } = await params
  const course = courses.find(item => item.id === slug)
  if (!course) notFound()
  return <ContentPage illustrated title={course.title} description={course.description} backHref="/cours" backLabel="Tous les cours en ligne">
    <PageJsonLd section="cours" path={course.href} title={course.title} />
    <h2>Ce que nous allons explorer</h2>
    <ul>{course.topics.map(topic => <li key={topic}>{topic}</li>)}</ul>
    <h2>Tarif et disponibilité</h2>
    <p>Tarif indicatif <strong>{course.price} €</strong></p>
    <p className={styles.upcoming}>Bientôt disponible</p>
    <h2>{course.exercise.title}</h2>
    <p>{course.exercise.instructions}</p>
    <figure><Illustration src={course.image} alt={course.imageAlt} large /></figure>
    <ReadingLinks links={course.reading} />
    <p>Vous préférez apprendre avec Alyssia en personne ? Découvrez les <Link href="/reservation">cours de couture à Seraing</Link>.</p>
  </ContentPage>
}
