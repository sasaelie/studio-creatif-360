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
    <h2>Signaler votre intérêt pour un atelier</h2>
    <p>En cliquant sur « Ça m’intéresse », vous aidez le Studio à choisir les prochains ateliers. Ce geste ne réserve aucune place. Supabase conserve le projet et une référence aléatoire propre à ce choix, sans nom, adresse e-mail ni lien avec votre compte. Seule l’équipe peut consulter les totaux.</p>
    <p>Pour éviter les doublons, votre navigateur garde cette référence le temps de confirmer le clic, puis la remplace par la mention « oui » pour cet atelier. Vous pouvez effacer cette mention en supprimant les données du site dans votre navigateur.</p>
    <h2>Afficher le plan de l’atelier</h2>
    <p>Le site charge Google Maps uniquement si vous ouvrez le plan. Google reçoit alors votre adresse IP et des informations sur votre navigateur. L’itinéraire s’ouvre sur le site de Google. Vous pouvez aussi utiliser l’adresse affichée avec l’application de votre choix. Consultez les <a href="https://policies.google.com/privacy?hl=fr">règles de confidentialité de Google</a>.</p>
    <h2>Réserver un atelier</h2>
    <p>Pour traiter votre demande puis assurer la séance réservée, nous avons besoin de votre nom, de votre prénom et de votre adresse e-mail. Ce traitement repose sur les démarches effectuées à votre demande et sur l’exécution de la réservation. Pour un enfant, son responsable légal indique aussi son nom complet et autorise la participation.</p>
    <p>Pour vous envoyer le suivi de votre demande et la confirmation de votre réservation, nous transmettons à Resend votre adresse e-mail et le contenu du message, dont les informations sur la séance, le statut du règlement et votre lien personnel. L’équipe reçoit un avis séparé sans ce lien. Le suivi des ouvertures et des clics dans ces e-mails est désactivé.</p>
    <p>Nous enregistrons dans Supabase, en Irlande, la séance, la date de vos accords, le mode de paiement et son statut. Seule l’équipe autorisée consulte la liste des participants. Gardez votre lien de suivi privé. Il permet de consulter la séance et le statut du règlement.</p>
    <h2>Votre espace personnel</h2>
    <p>Le compte est facultatif et réservé aux adultes. Pour un enfant, le responsable légal utilise son propre compte. Votre nom, votre prénom et votre adresse vérifiée permettent de préremplir vos inscriptions et de vous donner accès à vos réservations. Pour rattacher une ancienne réservation, il faut son lien personnel et la même adresse vérifiée.</p>
    <p>Supabase gère la connexion et Resend achemine les liens de validation et de récupération. Le cookie nécessaire à votre espace expire au bout d’une heure au maximum. Pour les administrateurs, la session et le cookie supplémentaire réservé à la gestion du Studio expirent au bout de 30 minutes au maximum. La déconnexion ferme les deux accès. Pour limiter les envois abusifs, les empreintes des demandes de lien sont retirées lors de la première demande suivant leur expiration après une heure.</p>
    <h2>Échanger avec l’équipe et le Cercle</h2>
    <p>Vos messages privés et leurs photos restent entre l’équipe et vous. Pour un justificatif bancaire, utilisez exclusivement la rubrique prévue dans votre réservation. Les photos envoyées dans la messagerie et le Cercle sont réencodées sans leurs métadonnées.</p>
    <p>Le partage dans le Cercle est facultatif. En publiant, vous acceptez de montrer votre création ou votre commentaire sous pseudonyme, après validation par l’équipe, aux membres du Cercle ou à ceux de la séance choisie. Partagez seulement vos propres créations, sans visage ni coordonnées. Vous pouvez retirer vos publications. L’équipe peut aussi les modérer.</p>
    <p>Ces données sont conservées dans Supabase pour fournir votre espace, répondre à vos demandes et permettre les échanges choisis. Pour retirer votre accord, demander la suppression de vos messages ou fermer votre compte, écrivez à l’équipe. La fermeture du compte ne vaut pas annulation de vos réservations.</p>
    <h2>Régler votre séance</h2>
    <p>Pour un virement, vous utilisez votre banque. Le site affiche le compte de l’ASBL et ne demande pas votre IBAN. Pour PayPal, le lien ouvre le profil du Studio avec le montant en euros. PayPal traite le paiement selon sa <a href="https://www.paypal.com/be/legalhub/paypal/privacy-full" rel="noreferrer">politique de confidentialité</a>. La banque et PayPal conservent leurs propres relevés.</p>
    <h2>Envoyer un justificatif de virement</h2>
    <p>Vous pouvez attendre que le virement arrive sur le compte de l’ASBL. Si vous souhaitez accélérer la vérification, vous pouvez aussi nous envoyer une capture depuis votre lien privé. Masquez votre IBAN, votre solde et les autres opérations. Vérifiez le résultat dans l’aperçu avant de donner votre accord.</p>
    <p>L’original reste sur votre appareil. Seul l’aperçu validé est envoyé, sans le nom ni les métadonnées du fichier d’origine. Nous le conservons chiffré dans Supabase, en Irlande. Seuls les administrateurs autorisés peuvent le consulter. La capture n’est jamais jointe aux e-mails.</p>
    <p>Le site supprime automatiquement la capture de la base active dès la validation du paiement ou le retrait de l’inscription. Tant que la demande reste en attente, l’image reste accessible à l’équipe. Vous pouvez nous contacter pour retirer votre accord. Les sauvegardes techniques peuvent conserver une copie chiffrée jusqu’à leur renouvellement.</p>
    <h2>Conservation et droits</h2>
    <p>Nous utilisons la fiche d’inscription pour organiser la séance et suivre le règlement. L’équipe la retire manuellement. Son retrait supprime la fiche de la liste et invalide le lien de réservation. Les justificatifs comptables de l’ASBL relèvent de ses obligations légales de conservation.</p>
    <p>Pour connaître la durée de conservation ou demander l’accès à vos données, leur rectification, leur effacement ou la limitation de leur traitement, écrivez à l’association. Vous pouvez également vous adresser à l’Autorité de protection des données en Belgique.</p>
    <h2>Nous écrire par e-mail</h2>
    <p>Nous utilisons votre adresse e-mail et les informations que vous choisissez de partager pour répondre à vos questions et préparer votre visite.</p>
    <h2>Un contact pour vos questions</h2>
    <p><a href={getEmailHref(email, 'Question sur mes données personnelles')}>{email}</a><br />{site.address.join(', ')}.</p>
  </ContentPage>
}
