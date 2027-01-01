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
    <p>Pour traiter votre demande puis assurer la séance réservée, nous avons besoin de votre nom, de votre prénom et de votre adresse e-mail. Ce traitement repose sur les démarches effectuées à votre demande et sur l’exécution de la réservation. Pour un enfant, son responsable légal indique aussi son nom complet et autorise la participation.</p>
    <p>Pour vous envoyer le suivi de votre demande et la confirmation de votre réservation, nous transmettons à Resend votre adresse e-mail et le contenu du message, dont les informations sur la séance, le statut du règlement et votre lien personnel. L’équipe reçoit un avis séparé sans ce lien. Nous avons désactivé le suivi des ouvertures et des clics.</p>
    <p>Nous enregistrons dans Supabase, en Irlande, la séance, la date de vos accords, le mode de paiement et son statut. Seule l’équipe autorisée consulte la liste des participants. Gardez votre lien de suivi privé. Il permet de consulter la séance et le statut du règlement.</p>
    <h2>Régler votre séance</h2>
    <p>Pour un virement, vous utilisez votre banque. Le site affiche le compte de l’ASBL et ne demande pas votre IBAN. Pour PayPal, le lien ouvre le profil du Studio avec le montant en euros. PayPal traite le paiement selon sa <a href="https://www.paypal.com/be/legalhub/paypal/privacy-full" rel="noreferrer">politique de confidentialité</a>. La banque et PayPal conservent leurs propres relevés.</p>
    <h2>Montrer un justificatif en direct</h2>
    <p>Vous pouvez attendre la vérification bancaire sans montrer de document. Si vous choisissez le direct, votre accord sert de base à cette présentation facultative. Avant l’envoi, masquez votre numéro de compte, votre solde et les opérations sans rapport avec l’atelier.</p>
    <p>Votre navigateur prépare l’image sans le nom du fichier ni ses métadonnées. Seul l’aperçu que vous validez passe par le relais Supabase Realtime, sous forme chiffrée. L’équipe peut le consulter pendant 45 secondes au maximum. Le site ne conserve aucune copie du justificatif. L’original reste sur votre appareil. Comme pour tout partage d’écran, une personne peut réaliser une capture distincte.</p>
    <h2>Conservation et droits</h2>
    <p>Nous utilisons la fiche d’inscription pour organiser la séance et suivre le règlement. L’équipe la retire manuellement. Son retrait supprime la fiche de la liste et invalide le lien de réservation. Les justificatifs comptables de l’ASBL relèvent de ses obligations légales de conservation.</p>
    <p>Pour connaître la durée de conservation ou demander l’accès à vos données, leur rectification, leur effacement ou la limitation de leur traitement, écrivez à l’association. Vous pouvez également vous adresser à l’Autorité de protection des données en Belgique.</p>
    <h2>Nous écrire par e-mail</h2>
    <p>Nous utilisons votre adresse e-mail et les informations que vous choisissez de partager pour répondre à vos questions et préparer votre visite.</p>
    <h2>Un contact pour vos questions</h2>
    <p><a href={getEmailHref(email, 'Question sur mes données personnelles')}>{email}</a><br />{site.address.join(', ')}.</p>
  </ContentPage>
}
