import Link from 'next/link'
import { BookOpen } from 'lucide-react'
import Ordinateur from '@/components/atelier/Ordinateur'
import buttons from '@/components/ui/ActionLink.module.css'
import ContentPage from '@/components/ui/ContentPage'
import Illustration from '@/components/ui/Illustration'
import { courses } from '@/data/courses'
import styles from '@/components/ui/ContentList.module.css'
import availability from './Availability.module.css'
import { pageMetadata } from '@/lib/page-metadata'

export const metadata = pageMetadata({
  title: 'Cours de couture en ligne pour débutants',
  description: 'Les cours de couture en ligne de StudioCreatif360 seront bientôt disponibles. Découvrez les modules sur la machine, les tissus et les patrons.',
  path: '/cours',
})

export default function CoursesPage() {
  return <ContentPage illustrated backHref="/#cours"
    title={<>Cours de couture <em>en ligne</em></>}
    description="Nos trois cours pour débutants sont en préparation. En attendant, vous trouverez dans chaque programme un exercice à essayer chez vous."
    visual={<span data-playing=""><Ordinateur /></span>}>
    <div className={styles.list}>
      {courses.map((course, index) => <article key={course.id} className={styles.item}>
        <div className={styles.copy}>
          <h2><Link className={styles.titleLink} href={course.href}>{course.title}</Link></h2>
          <p>{course.description}</p>
          <div className={availability.terms}>
            <span>Tarif indicatif <strong>{course.price} €</strong></span>
            <span className={availability.upcoming}>Bientôt disponible</span>
          </div>
          <Link href={course.href} aria-label={`Découvrir ce cours « ${course.title} »`} className={buttons.action}>
            <BookOpen size={18} aria-hidden="true" /> Découvrir ce cours
          </Link>
        </div>
        <div className={styles.illustration}>
          <Illustration src={course.image} alt={course.imageAlt} sizes="(min-width: 768px) 304px, (min-width: 480px) 400px, 85vw" priority={index === 0} />
        </div>
      </article>)}
    </div>
    <h2>Envie de coudre dès maintenant ?</h2>
    <p>Suivez nos <Link href="/blog">conseils pour débuter</Link> à la maison ou consultez les dates des <Link href="/reservation">ateliers en petit groupe à Seraing</Link>.</p>
  </ContentPage>
}
