import { getWorkshopContact } from '@/data/site'
import { getPublicContact } from '@/lib/contact-store'
import Container from './ui/Container'
import { frequentlyAskedQuestions } from '@/data/faq'
import styles from './Faq.module.css'

export default async function Faq() {
  const workshopContact = getWorkshopContact(await getPublicContact())
  return <section id="questions" className={styles.section} aria-labelledby="faq-title">
    <Container narrow>
      <h2 id="faq-title">Questions fréquentes</h2>
      <div className={styles.questions}>
        {frequentlyAskedQuestions.map(item => <details key={item.question}>
          <summary>{item.question}</summary>
          <p>{item.answer}</p>
        </details>)}
      </div>
      <p className={styles.contact}><a href={workshopContact.href}>{workshopContact.label}</a></p>
    </Container>
  </section>
}
