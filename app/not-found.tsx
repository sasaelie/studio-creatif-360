import Link from 'next/link'
import ContentPage from '@/components/ui/ContentPage'
import { getEmailHref } from '@/data/site'
import { getPublicContact } from '@/lib/contact-store'

export default async function NotFound() {
  const { email } = await getPublicContact()
  return <ContentPage title="Cette page n’existe pas" description="Le lien a peut-être changé. Retrouvons le bon chemin.">
    <p>Vous pouvez revenir aux ateliers ou nous contacter pour être accompagné.</p>
    <Link href="/#programme" className="button-primary">Consulter les ateliers</Link>{' '}
    <a href={getEmailHref(email)} className="button-secondary">Nous contacter par e-mail</a>
  </ContentPage>
}
