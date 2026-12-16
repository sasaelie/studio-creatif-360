import { notFound } from 'next/navigation'
import ContentPage from '@/components/ui/ContentPage'
import Illustration from '@/components/ui/Illustration'
import { courses } from '@/data/courses'
import styles from '../Availability.module.css'

type Props = { params: Promise<{ slug: string }> }

export function generateStaticParams() { return courses.map(course => ({ slug: course.id })) }

export async function generateMetadata({ params }: Props) {
  const { slug } = await params
  const course = courses.find(item => item.id === slug)
  return { title: course ? `${course.title} : cours de couture débutant` : 'Cours introuvable', description: course?.seoDescription, alternates: course ? { canonical: course.href } : undefined }
}

export default async function CoursePage({ params }: Props) {
  const { slug } = await params
  const course = courses.find(item => item.id === slug)
  if (!course) notFound()
  return <ContentPage illustrated title={course.title} description={course.description} backHref="/cours" backLabel="Tous les cours en ligne">
    <h2>Ce que nous allons explorer</h2>
    <ul>{course.topics.map(topic => <li key={topic}>{topic}</li>)}</ul>
    <h2>Tarif et disponibilité</h2>
    <p>Tarif indicatif <strong>{course.price} €</strong></p>
    <p className={styles.upcoming}>Bientôt disponible</p>
    <figure><Illustration src={course.image} alt={course.imageAlt} large /></figure>
  </ContentPage>
}
