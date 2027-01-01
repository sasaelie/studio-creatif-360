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
  return <ContentPage title={<>Vos données <em>personnelles</em></>} description="Quelles informations nous confiez-vous pour un atelier ? Voici comment nous les utilisons et comment exercer vos droits.">
    <h2>Consulter le site</h2>
    <p>{site.legalName} est responsable des informations recueillies sur ce site. L’hébergeur Vercel peut traiter des informations techniques, notamment l’adresse IP et les journaux de requêtes, pour fournir et sécuriser le service.</p>
    <h2>Afficher le plan de l’atelier</h2>
    <p>Le site charge Google Maps uniquement si vous ouvrez le plan. Google reçoit alors votre adresse IP et des informations sur votre navigateur. L’itinéraire s’ouvre sur le site de Google. Vous pouvez aussi utiliser l’adresse affichée avec l’application de votre choix. Consultez les <a href="https://policies.google.com/privacy?hl=fr">règles de confidentialité de Google</a>.</p>
    <h2>Réserver un atelier</h2>
    <p>Nous utilisons votre nom, votre prénom et votre adresse e-mail pour enregistrer la réservation et vous joindre en cas de changement. Pour un enfant, son responsable légal indique aussi son nom complet et autorise la participation.</p>
    <p>Pour vous envoyer le suivi de votre demande et la confirmation de votre réservation, nous transmettons à Resend votre adresse e-mail et le contenu du message, dont les informations sur la séance, le statut du règlement et votre lien personnel. L’équipe reçoit un avis séparé sans ce lien. Nous avons désactivé le suivi des ouvertures et des clics.</p>
    <p>Nous conservons le moyen de règlement et son statut. Le lien de la réservation permet de consulter la séance et le statut du règlement sans afficher les coordonnées du participant. Gardez-le privé. Si vous choisissez d’envoyer un justificatif par WhatsApp, masquez les informations bancaires inutiles.</p>
    <p>Nous enregistrons la séance choisie et la date de vos accords dans la base Supabase de l’ASBL, hébergée en Irlande. La liste est réservée à l’administration. Une inscription retirée est supprimée de la liste et libère la place.</p>
    <p>Pour connaître la durée de conservation ou demander l’accès à vos données, leur rectification, leur effacement ou la limitation de leur traitement, écrivez à l’association. Vous pouvez également vous adresser à l’Autorité de protection des données en Belgique.</p>
    <h2>Nous écrire par e-mail</h2>
    <p>Nous utilisons votre adresse e-mail et les informations que vous choisissez de partager pour répondre à vos questions et préparer votre visite.</p>
    <h2>Un contact pour vos questions</h2>
    <p><a href={getEmailHref(email, 'Question sur mes données personnelles')}>{email}</a><br />{site.address.join(', ')}.</p>
  </ContentPage>
}
