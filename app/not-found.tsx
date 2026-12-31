import Link from 'next/link'
import { CalendarDays, Mail } from 'lucide-react'
import buttons from '@/components/ui/ActionLink.module.css'
import ContentPage from '@/components/ui/ContentPage'
import { Puzzle } from '@/components/atelier/PetitsMotifs'
import { getEmailHref } from '@/data/site'
import { getPublicContact } from '@/lib/contact-store'

export default async function NotFound() {
  const { email } = await getPublicContact()
  return <ContentPage title={<>Cette page <em>n’existe pas</em></>} description="Il manque une pièce au puzzle. Le lien a peut-être changé." visual={<Puzzle />}>
    <p>Retrouvez les prochaines séances ou dites-nous ce que vous cherchiez.</p>
    <div className={buttons.group}>
      <Link href="/#programme" className={buttons.action}><CalendarDays size={18} aria-hidden="true" /> Consulter les ateliers</Link>
      <a href={getEmailHref(email)} className={buttons.action}><Mail size={18} aria-hidden="true" /> Nous contacter par e-mail</a>
    </div>
  </ContentPage>
}
