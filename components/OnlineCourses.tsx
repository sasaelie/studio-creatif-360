import Container from './ui/Container'
import TopicLink from './ui/TopicLink'
import { about } from '@/data/about'
import styles from './OnlineCourses.module.css'

export default function OnlineCourses() {
  return (
    <section id="cours" className={styles.section}>
      <Container narrow>
        <TopicLink title="Cours de couture en ligne" description={about.online} href="/cours" label="Découvrir les cours" />
      </Container>
    </section>
  )
}
