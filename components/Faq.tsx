import { Mail, MessageCircle } from 'lucide-react'
import { getWorkshopContact } from '@/data/site'
import { getPublicContact } from '@/lib/contact-store'
import Container from './ui/Container'
import { frequentlyAskedQuestions } from '@/data/faq'
import styles from './Faq.module.css'

export default async function Faq() {
  const workshopContact = getWorkshopContact(await getPublicContact())
  const ContactIcon = workshopContact.href.startsWith('mailto:') ? Mail : MessageCircle
  return <section id="questions" className={styles.section} aria-labelledby="faq-title">
    <Container narrow>
      <h2 id="faq-title">Questions fréquentes</h2>
      <div className={styles.questions}>
        {frequentlyAskedQuestions.map(item => <details key={item.question}>
          <summary>{item.question}</summary>
          <p>{item.answer}</p>
        </details>)}
      </div>
      <p className={styles.contact}>
        <a className={styles.question} href={workshopContact.href}>
          <ContactIcon size={18} aria-hidden="true" /> {workshopContact.label}
        </a>
      </p>
    </Container>
  </section>
}
