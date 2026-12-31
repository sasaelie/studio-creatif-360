import Link from 'next/link'
import ContentPage from '@/components/ui/ContentPage'
import { getEmailHref, site } from '@/data/site'
import { getPublicContact } from '@/lib/contact-store'
import { pageMetadata } from '@/lib/page-metadata'

export const metadata = pageMetadata({
  path: '/mentions-legales',
  title: 'Mentions légales',
  description: 'Identité, coordonnées et numéro d’entreprise de StudioCreatif360 ASBL à Seraing. Informations sur l’hébergement du site et les demandes d’atelier.',
})

export default async function LegalPage() {
  const { email } = await getPublicContact()
  return <ContentPage title={<>Mentions <em>légales</em></>} description="StudioCreatif360 ASBL édite ce site et organise les ateliers à Seraing.">
    <h2>{site.legalName}</h2>
    <p>{site.address.join(', ')}<br />Numéro d’entreprise {site.companyNumber}</p>
    <p>Publiée aux Annexes du Moniteur belge le {site.publicationDate}.</p>
    <p><Link href="/localisation">Plan d’accès à l’atelier</Link></p>
    <p>Pour joindre l’association, écrivez à <a href={getEmailHref(email)}>{email}</a>.</p>
    <h2>Hébergement</h2>
    <p><a href="https://vercel.com">Vercel</a> héberge ce site.</p>
    <h2>Informations sur les ateliers et les cours</h2>
    <p>La page <Link href="/reservation">Réserver un atelier</Link> indique les horaires, les tarifs et les places restantes des séances publiées. Pour participer, suivez les étapes jusqu’à la confirmation. Une demande de renseignements par e-mail ne réserve aucune place.</p>
    <h2>Données personnelles</h2>
    <p>Consultez la <Link href="/rgpd">politique de confidentialité</Link> pour comprendre le traitement des informations communiquées.</p>
  </ContentPage>
}
