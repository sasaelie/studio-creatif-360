import Link from 'next/link'
import { CalendarDays, Mail } from 'lucide-react'
import buttons from '@/components/ui/ActionLink.module.css'
import ContentPage from '@/components/ui/ContentPage'
import { getEmailHref } from '@/data/site'
import { getPublicContact } from '@/lib/contact-store'

export default async function NotFound() {
  const { email } = await getPublicContact()
  return <ContentPage title="Cette page n’existe pas" description="Le lien a peut-être changé. Retrouvons le bon chemin.">
    <p>Vous pouvez revenir aux ateliers ou nous contacter pour être accompagné.</p>
    <div className={buttons.group}>
      <Link href="/#programme" className={buttons.action}><CalendarDays size={18} aria-hidden="true" /> Consulter les ateliers</Link>
      <a href={getEmailHref(email)} className={buttons.action}><Mail size={18} aria-hidden="true" /> Nous contacter par e-mail</a>
    </div>
  </ContentPage>
}
