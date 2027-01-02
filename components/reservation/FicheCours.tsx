import type { CourseDetails } from '@/lib/course-details'
import styles from './FicheCours.module.css'

export default function FicheCours({ course, compact }: { course: CourseDetails; compact?: boolean }) {
  const { description, materials } = course
  if (!description && !materials) return null

  const content = <dl className={styles.sheet} data-course-details="">
    {description && <div>
      <dt>Description</dt>
      <dd>{description}</dd>
    </div>}
    {materials && <div>
      <dt>Matériel nécessaire</dt>
      <dd>{materials}</dd>
    </div>}
  </dl>
  const text = [description, materials].filter(Boolean).join('\n')
  if (compact || text.length > 420 || text.split('\n').length > 7) {
    return <details className={styles.fold}>
      <summary>Fiche du cours</summary>
      {content}
    </details>
  }
  return content
}
