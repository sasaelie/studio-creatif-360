import { notFound } from 'next/navigation'
import Link from 'next/link'
import { pageMetadata } from '@/lib/page-metadata'
import PageJsonLd from '@/components/seo/PageJsonLd'
import { Patron } from '@/components/atelier/PetitsMotifs'
import ReadingLinks from '@/components/ui/ReadingLinks'
import ContentPage from '@/components/ui/ContentPage'
import Illustration from '@/components/ui/Illustration'
import { courses } from '@/data/courses'
import styles from '@/components/ui/ContentList.module.css'
import availability from '../Availability.module.css'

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
  const [verb, ...subject] = course.title.split(' ')
  return <ContentPage illustrated backHref="/cours" backLabel="Tous les cours en ligne"
    title={<>{verb} <em>{subject.join(' ')}</em></>}
    description={course.description}
    visual={course.id === 'patron' ? <Patron /> : <div className={styles.sketch} aria-hidden="true">
      <Illustration src={`/atelier/${course.id}.svg`} alt="" priority />
    </div>}>
    <PageJsonLd section="cours" path={course.href} title={course.title} />
    <div className={styles.guide}>
      <section className={availability.programme}>
        <h2>Au programme du cours en ligne</h2>
        <div className={availability.terms}>
          <span>Tarif indicatif <strong>{course.price} €</strong></span>
          <span className={availability.upcoming}>Bientôt disponible</span>
        </div>
        <ul>{course.topics.map(topic => <li key={topic}>{topic}</li>)}</ul>
      </section>
      <figure className={styles.illustration}>
        <Illustration src={course.image} alt={course.imageAlt} sizes="(min-width: 768px) 352px, (min-width: 480px) 400px, 85vw" />
      </figure>
    </div>
    <section className={availability.exercise}>
      <p className={styles.category}>À essayer chez vous</p>
      <h2>{course.exercise.title}</h2>
      <p>{course.exercise.instructions}</p>
    </section>
    <div className={styles.more}><ReadingLinks links={course.reading} /></div>
    <p>Vous préférez apprendre en petit groupe ? Consultez les dates des <Link href="/reservation">cours de couture à Seraing</Link>.</p>
  </ContentPage>
}
