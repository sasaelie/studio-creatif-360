import ContentPage from '@/components/ui/ContentPage'
import { getEmailHref, site } from '@/data/site'
import { getPublicContact } from '@/lib/contact-store'
import { pageMetadata } from '@/lib/page-metadata'

export const metadata = pageMetadata({
  path: '/rgpd',
  title: 'Confidentialité',
  description: 'Vos données lors d’une inscription à un atelier de StudioCreatif360 et vos droits auprès de l’association.',
})

export default async function PrivacyPage() {
  const { email } = await getPublicContact()
  return <ContentPage title="Votre confidentialité" description="Comprendre ce qui se passe lorsque vous consultez le site ou réservez un atelier.">
    <h2>Consulter le site</h2>
    <p>{site.legalName} est responsable des informations recueillies sur ce site. L’hébergeur Vercel peut traiter des informations techniques, notamment l’adresse IP et les journaux de requêtes, pour fournir et sécuriser le service.</p>
    <h2>Réserver un atelier</h2>
    <p>Pour gérer votre réservation et vous joindre en cas de changement, nous avons besoin du nom et du prénom de la personne inscrite, de l’adresse e-mail et du numéro de téléphone de contact. Pour un enfant, le responsable légal communique ses propres coordonnées, son nom complet et son autorisation de participation.</p>
    <p>Nous enregistrons la séance choisie et la date de vos accords dans la base Supabase de l’ASBL, hébergée en Irlande. La liste est réservée à l’administration. Une inscription retirée est supprimée de la liste et libère la place.</p>
    <p>Pour connaître la durée de conservation ou demander l’accès à vos données, leur rectification, leur effacement ou la limitation de leur traitement, écrivez à l’association. Vous pouvez également vous adresser à l’Autorité de protection des données en Belgique.</p>
    <h2>Nous écrire par e-mail</h2>
    <p>Si vous nous contactez par e-mail, votre message contient les informations que vous avez choisies de communiquer. L’adresse de contact reste disponible pour vos questions.</p>
    <h2>Traitement de votre message</h2>
    <p>Les coordonnées communiquées servent à répondre à votre demande et à organiser l’échange sur l’atelier. Pour connaître les conditions de conservation de votre correspondance ou exercer vos droits relatifs à vos données, contactez directement l’association.</p>
    <h2>Un contact pour vos questions</h2>
    <p><a href={getEmailHref(email, 'Question sur mes données personnelles')}>{email}</a><br />{site.address.join(', ')}.</p>
  </ContentPage>
}
