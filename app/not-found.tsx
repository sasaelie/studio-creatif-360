import Link from 'next/link'
import ContentPage from '@/components/ui/ContentPage'
import { site } from '@/data/site'

export default function NotFound() {
  return <ContentPage title="Cette page n’existe pas" description="Le lien a peut-être changé. Retrouvons le bon chemin.">
    <p>Vous pouvez revenir aux ateliers ou nous contacter pour être accompagné.</p>
    <Link href="/#programme" className="button-primary">Consulter les ateliers</Link>{' '}
    <a href={`mailto:${site.email}`} className="button-secondary">Nous contacter par e-mail</a>
  </ContentPage>
}
