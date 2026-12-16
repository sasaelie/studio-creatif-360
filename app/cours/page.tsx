import Link from 'next/link'
import { BookOpen } from 'lucide-react'
import buttons from '@/components/ui/ActionLink.module.css'
import ContentPage from '@/components/ui/ContentPage'
import Illustration from '@/components/ui/Illustration'
import { courses } from '@/data/courses'
import { about } from '@/data/about'
import styles from '@/components/ui/ContentList.module.css'
import availability from './Availability.module.css'

export const metadata = {
  title: 'Cours de couture en ligne pour débutants',
  description: 'Les cours de couture en ligne de StudioCreatif360 seront bientôt disponibles. Découvrez les modules sur la machine, les tissus et les patrons.',
  alternates: { canonical: '/cours' },
}

export default function CoursesPage() {
  return <ContentPage illustrated title="Cours de couture en ligne" description={about.online} backHref="/#cours" backLabel="Retour à l’accueil">
    <div className={styles.list}>
      {courses.map(course => <article key={course.id} className={styles.item}>
        <div className={styles.illustration}><Illustration src={course.image} alt={course.imageAlt} sizes="(min-width: 768px) 224px, 85vw" /></div>
        <div className={styles.copy}>
          <h2><Link className={styles.titleLink} href={course.href}>{course.title}</Link></h2>
          <p>{course.description}</p>
          <p className={styles.label}>Tarif indicatif {course.price} € <span className={availability.upcoming}>Bientôt disponible</span></p>
          <Link href={course.href} className={buttons.action}><BookOpen size={18} aria-hidden="true" /> Découvrir ce cours</Link>
        </div>
      </article>)}
    </div>
  </ContentPage>
}
