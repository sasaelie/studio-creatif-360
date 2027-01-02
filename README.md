# Studio Créatif 360

Site Next.js (App Router), React, TypeScript et Tailwind CSS.

## Installation sur PC

Utiliser Node.js 24 (version testée dans `.nvmrc`) et npm 11.
Avec nvm : `nvm install` puis `nvm use`. Sur Windows, avec nvm-windows,
utiliser `nvm install 24.22.1` puis `nvm use 24.22.1`.

Depuis la racine du projet :

```sh
npm ci
npm run dev
```

Ouvrir http://localhost:3000. Sans configuration Supabase, la vitrine fonctionne et le planning propose le contact de l’atelier.

## Vérifications avant publication

```sh
npm run check
node tests/booking-notifications.node.mjs
node tests/member-mail.node.mjs
node tests/member-photo.node.mjs
npm audit
npx playwright install chromium
npm run test:e2e
npm run start
```

`check` contrôle l'encodage des sources, compile le site puis vérifie les types.
`npm run check:encoding` contrôle séparément les fichiers UTF-8 et recherche les
séquences caractéristiques d'une conversion de caractères erronée. Le diagnostic
indique le fichier, la ligne et le texte concerné ; il bloque la vérification si
une anomalie est détectée. Cette recherche ciblée ne garantit pas de reconnaître
toutes les formes possibles de texte corrompu.

Ce contrôle ne remplace pas les tests
dans un navigateur. Vérifier les largeurs 320, 390, 768, 1024 et 1440 px,
le clavier, le zoom et les liens. Le téléchargement des polices Google nécessite
un accès réseau lors de la compilation.

## Chemins et publication

Les imports `@/` sont résolus depuis la racine par `tsconfig.json`.
Les images de `public/` sont référencées par `/nom-du-fichier.jpg`.
Respecter la casse des noms, notamment sur les hébergements Linux.

Publier sur un hébergement compatible Next.js avec Node 24, en utilisant
`npm ci`, `npm run build` et `npm run start` (ou l'intégration Next de l'hébergeur).
GitHub stocke le code ; GitHub Pages ne lance pas un serveur Next.js.
Le site suppose un déploiement à la racine du domaine. Un sous-répertoire
nécessite une configuration et une validation spécifiques des liens et images.

Les pages mission (`/notre-mission`), localisation (`/localisation`), catalogue
(`/cours`), réservation, blog et informations légales sont implémentées.

## Ateliers et inscriptions

Sur l’accueil, `#activites` mène au catalogue `/ateliers`. Les séances de couture
pour enfants et adultes sont distinctes. Le dessin et le flocage sont en préparation.
Les cours en ligne présentent leur programme et la mention « Bientôt disponible ».

La carte Jeux reste grisée, sans lien ni contrôle interactif. La page
`/patron-gratuit` propose le gabarit du chouchou, généré à partir de
`lib/patron-chouchou.ts` au moment de la compilation. Vérifier le carré de 5 cm
après impression à taille réelle sur une feuille A4 en paysage.

Le composant `components/atelier/PlanAtelier.tsx` reprend `site.address` dans
`data/site.ts` sur l’accueil et sur `/localisation`. Conserver le numéro de boîte
après la virgule dans la première ligne. Google Maps reçoit l’adresse du bâtiment
seulement à l’ouverture du plan ou de l’itinéraire. L’adresse et le lien
d’itinéraire restent utilisables sans JavaScript.

L’accueil (`#programme`) et `/reservation` utilisent tous deux
`components/reservation/Seances.tsx`. Une demande réserve une place dans une séance
collective. Le responsable légal autorise chaque enfant séparément. Le calendrier
regroupe les créneaux par intitulé, public, tarif et contenu de la fiche, en heure de Bruxelles.

Dans « Créer un atelier », les tarifs de couture pour débutants sont proposés uniquement
pour l’intitulé initial. Pour un autre cours, renseigner le prix par place.
Les rubriques « Description » et « Matériel nécessaire » sont facultatives et acceptent
respectivement 2 000 et 1 000 caractères de texte brut. Chaque rubrique remplie
s’affiche automatiquement pour toutes les dates du cours. Les modifications depuis
« Mes ateliers » s’appliquent aux dates à venir sans inscription. Une inscription
sur l’une de ces dates protège la fiche de la série.

Dans le projet Supabase du Studio, installer une fois `supabase/contact-settings.sql`
puis `supabase/workshops.sql`, `supabase/series.sql`, `supabase/planning.sql`,
`supabase/suppression.sql`, `supabase/gestion.sql`, `supabase/bank-settings.sql`, `supabase/paypal-settings.sql`, `supabase/live-proof.sql`,
`supabase/transfer-proofs.sql`, `supabase/payment-confirmation.sql` puis `supabase/course-details.sql` dans cet ordre avant d’ouvrir les
réservations. Sur une base déjà initialisée, appliquer uniquement les migrations
manquantes. Les variables serveur `STUDIO_SUPABASE_URL` et
`STUDIO_SUPABASE_PUBLISHABLE_KEY` suffisent pour lire le planning et réserver.
Aucune clé de service n’est nécessaire. Seul un déploiement de production utilise
le planning de production. Aucun compte n’est créé à l’installation.

Sur Vercel Preview, la réservation propose par défaut un essai en mémoire.
Les onglets « Organisateur » et « Participants » partagent les mêmes séances et
inscriptions fictives jusqu’au rechargement de la page. Ouvrir
`/reservation?vue=organiser` pour commencer par le planning ou
`/reservation?vue=paiement` pour simuler un virement sur la dernière place.

- Le règlement sur place confirme directement la réservation. PayPal attend le
  résultat simulé du prestataire. Le participant effectue un virement instantané
  ou classique dans sa propre application bancaire. Le site affiche le bénéficiaire,
  le montant, l’IBAN et la communication. Il ne reçoit aucune réponse de la banque.
  Dans l’essai, utiliser uniquement les coordonnées fictives, sans effectuer de
  virement. Choisir une image fictive, contrôler l’aperçu puis cliquer sur
  « Envoyer le justificatif » dès que l’ordre est donné. Télécharger
  l’exemple ne joint aucun fichier. Ne jamais utiliser un document bancaire réel.
- Avant cet envoi, seule la place est retenue. L’organisateur ne voit ni la
  fiche ni les coordonnées. Le délai réglable de 15 minutes inclut le dépôt.
  Une fois la preuve envoyée, la place reste retenue jusqu’à la décision de
  l’équipe. Le rappel interne (48 h par défaut) ne libère aucune place.
  Un virement qui prend trois jours se confirme dès que le compte est crédité et
  que l’organisateur le valide. Le dépôt seul ne déclenche aucun QR code.
- Une seule image fixe JPEG ou PNG de 3 Mo maximum (3 145 728 octets),
  25 mégapixels et 8 192 pixels par côté maximum. Vérifier extension, type,
  structure, dimensions et décodage. La copie réencodée, sans nom ni métadonnées
  d’origine, reste dans la page jusqu’à la décision ou à la demande de remplacement.
  WhatsApp et e-mail montrent uniquement un aperçu du message après envoi.
- Dans « Réservations », filtrer les virements, examiner le justificatif et
  vérifier le crédit avant de confirmer. L’envoi et le paiement sont simulés.
  Le QR ouvre les détails dans le même navigateur tant que l’essai reste ouvert.
  L’annulation libère la place, invalide ce lien et signale les paiements à
  examiner dans l’historique. Aucun remboursement automatique.

La simulation de dépôt est réservée aux images fictives. Pour les réservations réelles,
le dépôt facultatif décrit ci-dessous permet à l’équipe de consulter la capture plus tard.
Une capture ne prouve jamais le crédit bancaire.

Cet essai ne donne aucun droit dans `/admin`. Utiliser des données fictives.
Utiliser `STUDIO_DEMO=1` en local pour l’essai, ou `STUDIO_DEMO=0` sur un aperçu
Vercel pour tester les données Supabase du périmètre preview après migration.
L’environnement de production ignore l’option de démonstration.

Après activation de l’accès administrateur, ouvrir `/admin/seances`.
« Participants » lance une simulation sur une copie des séances publiées.
Des identités fictives occupent les places déjà réservées. Les actions de
l’organisateur fictif, dont les confirmations, restent dans le navigateur.
« Terminer la simulation » rétablit le planning enregistré. Sur le site en
production, les QR d’essai de l’équipe ouvrent `/admin/seances/billet` dans une session administrateur active.
Les participants ouvrent leur réservation réelle sous `/reservation/billet` sans compte.

Dans « Mes ateliers », chaque création regroupe ses propres séances. Le filtre
« Avec inscriptions » porte sur les dates à venir. « Réservations » permet de
chercher une personne, un atelier ou une référence et de vérifier les paiements.
Une mise en brouillon suspend les prochaines inscriptions sans annuler les
réservations existantes. La republication rouvre toutes les prochaines dates.
Une séance sans inscrit peut changer de date ou d’horaire. Les changements
communs (intitulé, groupe, capacité, tarif et règlements) exigent que toutes
les séances à venir soient sans inscription. Le planning conserve 30 jours
d’historique à l’écran. Pour les séances plus anciennes, seules les inscriptions
dont un justificatif attend encore une décision restent visibles. Après validation,
la confirmation par e-mail utilise la fiche ciblée de l’inscription, même si la séance
vient de disparaître du planning. La réouverture du suivi actualise le paiement
sans supprimer les masques d’une capture en préparation.

Pour créer une série, sélectionner dans « Calendrier »
une date et choisir « Créer un atelier ». Renseigner les heures de début et de fin.
Avec « Plusieurs jours », cocher les jours souhaités dans les sept dates à partir
de la date choisie. « Toute la semaine » active les sept jours. Chaque plage peut
ensuite être modifiée séparément. La répétition du planning sur 2 à 52 semaines
inclut la première semaine. Les horaires restent ceux de la Belgique.
Les dates doivent se trouver dans les 365 prochains jours. Un conflit annule
toute la création. Chaque occurrence peut rester en brouillon ou être rouverte
séparément. Les modèles enfants et adultes préremplissent la durée
et le prix. La capacité est limitée à cinq personnes. Fermer les inscriptions cache
la date tout en conservant les inscrits. Un créneau fermé avec des inscrits reste
occupé. Prévenir la personne avant de retirer définitivement son inscription.

Depuis une séance, « Supprimer l’atelier » retire définitivement toutes les dates
issues de la même création, y compris les séances passées, fermées et en brouillon.
Les ateliers créés séparément restent indépendants, même si leurs noms sont identiques.
Déplier le récapitulatif pour vérifier les dates. En présence d’inscriptions, vérifier
les règlements, contacter les inscrits et traiter les remboursements nécessaires avant
de confirmer. La suppression efface aussi les inscriptions et leurs références de
paiement et invalide leurs liens. Elle ne déclenche aucun message ni remboursement.
Si les données changent entre la lecture et la confirmation, relire le récapitulatif.

Dans la carte « Cours particuliers et ateliers privés » de `/ateliers#prive`,
« Découvrir les projets » ouvre `/ateliers/prives`. Les trois silhouettes sont des
liens directs vers les magazines du kimono, du training et de la djellaba.
Les projets et le déroulement de l’atelier sont définis dans
`data/ateliers-prives.ts`. Les aperçus WebP se trouvent dans
`public/atelier/silhouettes`. Le sommaire et le volet explicatif fonctionnent
sans JavaScript. Les réservations privées sont fermées.
La carte `/ateliers#anniversaire` ouvre la présentation du cours d’anniversaire.
Avec `supabase/contact-settings.sql` déjà installé, appliquer une fois
`supabase/workshop-interest.sql`. Les fiches anniversaire, kimono, training
et djellaba proposent « À venir · Ça m’intéresse ». Chaque clic volontaire
transmet uniquement le projet et une référence aléatoire par tentative.
La référence est réutilisée en cas de réponse perdue. Après confirmation,
le navigateur mémorise uniquement le choix par projet si son stockage le permet.
Les administrateurs voient les totaux cumulés dans `/admin/statistiques`.
Les environnements de production et d’essai sont séparés. Les chiffres mesurent
des marques d’intérêt, sans garantie d’unicité entre appareils ou après effacement
des données du navigateur. Aucun message ni aucune réservation ne sont créés.
Le test SQL `tests/workshop-interest.sql` s’exécute dans la base locale jetable.
Avec le simulateur d’administration, lancer `tests/interest.spec.ts` sur mobile.
Le calendrier de `/reservation` est dédié aux cours collectifs.

### Règlements et réservations

Les ateliers gratuits et le règlement sur place donnent accès au QR dès l’inscription.
Pour un virement ou PayPal, la place reste retenue sans expiration automatique.
L’équipe rapproche le montant et la référence avant de confirmer ou de libérer la place.
Le site ne prélève aucun paiement et ne rembourse pas automatiquement.

#### PayPal.Me

1. Depuis le compte professionnel de l’ASBL, créer ou retrouver son [profil PayPal.Me](https://www.paypal.com/paypalme/).
2. Dans `/admin/paypal`, coller le lien du profil sans montant. Vérifier le nom de l’ASBL sur
   la page PayPal avant de confirmer le réglage. Ne jamais saisir de mot de passe PayPal sur le site.
3. Dans `/admin/seances`, choisir PayPal pour les séances voulues. Le profil de chaque demande payante
   reste figé jusqu’à validation ou retrait. La désactivation concerne les nouvelles demandes.
   Conserver un autre mode de paiement sur les séances publiées.
4. Le lien du participant propose le montant en euros. Contrôler dans l’activité PayPal de l’ASBL
   la référence, la devise et le montant reçu avec le statut « Terminé ». Confirmer dans l’agenda.
   Le clic et le retour depuis PayPal ne valident rien. Les aperçus ne proposent pas de paiement réel.
   La variable `STUDIO_PAYPAL_ME` sert uniquement aux demandes antérieures à la migration.

#### Virement et justificatif facultatif

Le participant règle depuis sa banque avec les coordonnées de l’ASBL renseignées
dans `/admin/virements`. Le site ne lui demande ni IBAN ni accès bancaire.
Le participant peut attendre le crédit sur le compte de l’ASBL ou choisir « Joindre un justificatif »
depuis son lien privé. Il masque les données inutiles, confirme l’aperçu et peut quitter la page.
L’équipe ouvre « Voir le justificatif » dans la fiche de l’inscrit sous `/admin/seances`.
La consultation seule ne confirme rien. Si l’équipe accepte la preuve avant réception, elle doit
ensuite vérifier le crédit sur le compte de l’ASBL. Le statut validé représente sa décision.

Le navigateur vérifie le PNG ou JPEG (3 Mo et 25 Mpx maximum). L’aperçu masqué est limité à
168 000 octets et 1 440 pixels de côté. Le serveur décode et réencode le JPEG sans métadonnées,
puis le chiffre avec AES-256-GCM en liant l’image à la demande et à son environnement.
Le planning reçoit seulement les identifiants des inscriptions avec justificatif. L’ouverture
nécessite une session administrateur et une inscription toujours en attente. L’image disparaît
du site à la validation ou au retrait, dans la même transaction. Une demande non traitée conserve
son image. Les sauvegardes chiffrées suivent le cycle de rétention de l’hébergeur.

Après la migration, utiliser une variable serveur sensible `STUDIO_PROOF_KEY` propre à chaque
environnement (32 octets aléatoires en hexadécimal minuscule). Seule son empreinte dérivée
se configure dans `studio_private.proof_writers(scope, digest)`. Le jeton est le SHA-256 en
hexadécimal de la chaîne UTF-8 `studio-proof-writer/v1/<scope>/<clé hexadécimale>`.
Le champ `digest` est le SHA-256 en hexadécimal de ce jeton en texte. Ne jamais copier la clé
ou le jeton dans le SQL, le dépôt, les journaux ou les variables publiques. Avant de changer
la clé, traiter les dépôts existants ou les rechiffrer. Sans configuration, le règlement par
virement reste possible et l’équipe peut vérifier le crédit auprès de la banque.

Le participant doit conserver le lien privé de suivi. Il affiche la réservation
et son QR après confirmation, sans compte ni coordonnées du participant.
Dans l’agenda, sélectionner la date, puis « Voir les inscrits ». Pour un virement,
rapprocher le montant et la référence du crédit sur le compte de l’ASBL. Choisir
« Confirmer le virement », cocher la vérification et confirmer le paiement.
En production, le Studio adresse au participant un lien personnel dès l’inscription.
Le règlement sur place ou la gratuité donnent accès au QR code immédiatement.
Pour un virement ou PayPal à vérifier, le premier e-mail permet de suivre la demande.
Enregistrer le règlement dans l’agenda déclenche la confirmation avec accès au QR code.
L’adresse publique configurée dans l’administration reçoit les réponses et un avis
séparé à chaque inscription, sans le lien personnel du participant.

L’expéditeur est `reservations@studiocreatif360.be`. Configurer `RESEND_API_KEY`
uniquement sur le serveur de production avec le droit d’envoi limité au domaine
vérifié. Garder le suivi des ouvertures et des clics désactivé. Les aperçus et les
simulations ne déclenchent aucun envoi. Chaque type de message a une clé
d’idempotence par demande. Resend la conserve 24 h. Le serveur tente un nouvel
envoi en cas de panne temporaire. Une réponse positive indique que Resend a
accepté le message. Consulter le suivi Resend pour vérifier sa livraison.

En cas d’échec, la demande ou le règlement reste enregistré. La transmission manuelle
reste disponible. Avec « Envoyer la réservation », le serveur vérifie les droits et la réservation avant
de délivrer le lien. « Préparer l’e-mail » ouvre un brouillon adressé au contact
de l’inscription. L’organisateur valide l’envoi dans sa messagerie. Le partage
natif, si disponible, propose l’image PNG du QR ou le lien. Le téléchargement
du PNG reste accessible sur ordinateur. Ne pas diffuser le lien personnel.
Le retrait de l’inscription invalide le lien de la réservation réelle. Le QR de démonstration
reste lié à la page d’essai et n’atteste aucune réservation réelle. L’encaissement reste externe.

## Modifier les coordonnées depuis son téléphone

### Virements

1. Après connexion, ouvrir « Virements » depuis `/admin` ou l’agenda.
2. Saisir le bénéficiaire exact et l’IBAN. Relire les valeurs puis choisir
   « Confirmer et enregistrer ». Le contrôle de la clé IBAN détecte des fautes
   de frappe. Seule la banque peut confirmer la correspondance avec le titulaire.
3. Dans les règlements de l’atelier, cocher « Virement bancaire » pour le proposer.
   Une modification du compte s’applique aux nouvelles demandes sans redéploiement.

Le formulaire et les modifications sont réservés aux administrateurs de l’ASBL.
Deux onglets ne peuvent pas écraser leurs modifications respectives. Les comptes
des environnements d’aperçu et de production sont séparés. Aucune coordonnée de
paiement réelle ne doit être saisie dans l’aperçu. La démo en mémoire reste fictive.

Les coordonnées de destination sont visibles sans compte participant pour une séance
ouverte proposant le virement. Le navigateur les demande lorsque le participant
sélectionne ce mode de paiement. Attendre la référence de réservation avant de payer.
Pour une demande en attente, la base conserve le compte indiqué lors de l’inscription
jusqu’au paiement ou au retrait. Le calendrier et les listes publiques n’incluent
aucune coordonnée bancaire.

Sur une installation existante, un IBAN valide fourni par `STUDIO_BANK_IBAN`
sert uniquement en l’absence de compte enregistré, ou pour les anciens virements
créés avec ce réglage. Garder la variable inchangée jusqu’au traitement de ces demandes.
Si les fonctions bancaires de Supabase sont indisponibles, le site suspend le
virement et laisse les autres modes de paiement configurés accessibles.

### Contact public et accès

L’administrateur se connecte dans « Mon espace » puis choisit « Administration ».
Le lien direct `/admin` reste disponible. Depuis cette page, l’équipe peut
enregistrer l’e-mail public, un numéro WhatsApp au format international et une
précision de contact. Laisser WhatsApp vide propose l’e-mail aux visiteurs.
Une session dure au maximum 30 minutes. Les élèves peuvent consulter les cours
et réserver une place sans compte sur ce site.

Pour inviter un administrateur, vérifier la référence du projet dédié au Studio.
Dans un environnement serveur de confiance, créer une invitation Supabase Auth
avec `auth.admin.generateLink` de type `invite`. Vérifier l’adresse retournée et
inscrire uniquement son identifiant (UUID) dans `studio_private.contact_admins.user_id`.
Envoyer individuellement le lien `/admin/activer#invitation=<hashed_token>` sur le
domaine du Studio. Le lien est confidentiel et à usage unique. Ne jamais le journaliser.
Après validation du mot de passe, Supabase vérifie l’adresse grâce à l’invitation.
La base exige un identifiant autorisé et une adresse confirmée. Pour retirer l’accès,
supprimer l’identifiant de la table privée et retirer l’adresse de la configuration.

Configurer les variables serveur `STUDIO_SUPABASE_URL`,
`STUDIO_SUPABASE_PUBLISHABLE_KEY` et `STUDIO_ADMIN_EMAILS` sur Vercel pour
l’environnement concerné, puis redéployer avant l’envoi. Séparer les adresses par
des virgules. L’ancienne variable `STUDIO_ADMIN_EMAIL` reste compatible si la liste
est absente. L’adresse de connexion est distincte
de l’e-mail public. Les coordonnées de prévisualisation et de production ont
chacune leur fiche. Un enregistrement met à jour les pages publiques de son
environnement. En cas de conflit entre deux onglets, relire la fiche affichée.

### Espace des membres

Le menu propose « Mon espace » (`/espace`) à tous. Un adulte vérifie son e-mail, choisit un mot de passe
et renseigne ses nom et prénom. Le responsable légal réserve pour un enfant.
Les réservations en mode invité restent possibles. Pour en rattacher une à un
profil, il faut son lien individuel et la même adresse e-mail vérifiée.

L’équipe dispose des mêmes six rubriques et d’un accès supplémentaire à
l’administration, utilisable même avant de compléter son profil. Les réservations,
les échanges et les créations de la vue élève appartiennent au compte connecté.
Le profil personnel et l’autorisation administrative sont indépendants.
La création du profil ne donne aucun droit de gestion. Le serveur vérifie
l’identité, la liste des adresses et le rôle dans Supabase à chaque requête de gestion.

Une seule session Supabase alimente les deux vues. Le cookie personnel est valable
une heure au maximum. Pour l’équipe, la durée maximale est de 30 minutes et un
second cookie limité à `/admin` doit correspondre à la même session. Les deux
cookies sont HttpOnly. La déconnexion depuis l’une des vues ferme les deux accès.

Après `payment-confirmation.sql`, appliquer une fois dans `supabase/` les scripts
`members.sql`, `member-messages.sql`, `member-circle.sql` puis `member-access.sql`.
Sur une base déjà à jour pour le Cercle, seul le dernier script est nécessaire.
Les photos JPEG et PNG de 3 Mo maximum sont réencodées sans métadonnées.
Les messages privés restent entre un membre et l’équipe. Les publications
et commentaires du Cercle attendent la validation de l’équipe dans `/admin/cercle`.

Déployer `supabase/functions/member-access/index.mjs` sur Supabase avec
`verify_jwt=false`. La fonction vérifie le secret dédié via `studio_member_mail`,
réservée au rôle `service_role`. Seule la fonction utilise la clé de ce rôle.
Configurer sur le serveur Vercel de production la variable sensible
`STUDIO_MEMBER_MAIL_KEY` (32 octets aléatoires encodés en hexadécimal minuscule).
Conserver uniquement l’empreinte SHA-256 du texte de cette clé, encodée en
hexadécimal, dans `studio_private.member_mail_server.digest`. Ne jamais exposer
ces valeurs dans le navigateur ou les journaux. Le site envoie les liens à usage
unique via Resend en production. Les aperçus et les simulations n’envoient aucun lien.

Pour tester les droits d’accès sur une base locale jetable avec les rôles
Supabase et les migrations du Studio, exécuter les scripts `tests/members.sql`,
`tests/member-messages.sql`, `tests/member-circle.sql` et `tests/member-access.sql`. Chaque scénario annule
ses écritures à la fin.

### Tester l’administration en local

Le simulateur conserve les contacts et les sessions en mémoire jusqu’à son arrêt.
Avec Node 24, après `npm ci` et `npx playwright install chromium`, créer à la
racine du dépôt un fichier `.env.studio-qa` avec ces valeurs fictives. Git ignore ce fichier.

```dotenv
STUDIO_TEST_ADMIN_LOCAL=1
STUDIO_SUPABASE_URL=http://127.0.0.1:3388
STUDIO_SUPABASE_PUBLISHABLE_KEY=sb_publishable_studio_qa_local
STUDIO_ADMIN_EMAILS=admin@example.test,admin2@example.test
STUDIO_TEST_ADMIN_PASSWORD=mot-de-passe-du-simulateur
CI=1
```

Dans un premier terminal à la racine du dépôt, démarrer le simulateur.

```sh
node --env-file=.env.studio-qa tests/fixtures/supabase-fixture.cjs
```

Dans un second terminal au même endroit, compiler le site avec la configuration
locale, puis lancer les tests. Playwright démarre son serveur sur le port 3120
et le ferme après le test.

```sh
node --env-file=.env.studio-qa node_modules/next/dist/bin/next build
node --env-file=.env.studio-qa node_modules/@playwright/test/cli.js test tests/admin.spec.ts --project=bureau --workers=1
node --env-file=.env.studio-qa node_modules/@playwright/test/cli.js test tests/members.spec.ts tests/unified-access.spec.ts --project=mobile --workers=1
```

Les scénarios vérifient la connexion, la publication des coordonnées, un conflit
entre deux onglets, le retrait de WhatsApp, le passage entre les deux vues,
l’isolement des réservations, l’expiration et la déconnexion. Arrêter le
simulateur avec `Ctrl+C` dans le premier terminal pour effacer les données d’essai.

### Tester les réservations sur des données fictives

Pour les deux onglets de l’essai, exécuter `STUDIO_DEMO=1 npm run test:e2e -- tests/course-details.spec.ts tests/calendrier.spec.ts tests/simulation.spec.ts tests/paiements.spec.ts`
après compilation. Pour vérifier le parcours de l’administrateur authentifié avec le simulateur,
laisser cette variable désactivée.

Après `npm run check`, utiliser deux terminaux distincts à la racine du projet.
Dans chacun, définir uniquement les valeurs de simulation ci-dessous (shell POSIX).

```sh
export STUDIO_E2E=1 CI=1 VERCEL_ENV=preview STUDIO_ADMIN_EMAIL=admin@example.test
export STUDIO_PROOF_KEY=$(node -p "require('node:crypto').randomBytes(32).toString('hex')")
export STUDIO_BANK_IBAN=BE68539007547034 # Exemple de test local, ne jamais faire de virement
export STUDIO_SUPABASE_URL=http://127.0.0.1:37391
export STUDIO_SUPABASE_PUBLISHABLE_KEY=studio-local-publishable
```

Dans le premier, lancer `node tests/fixtures/studio-api.mjs`.
Dans le second, lancer `npm run test:e2e -- --project=mobile --workers=1 tests/bank.spec.ts tests/reservation.spec.ts tests/paypal.spec.ts tests/justificatif-differe.spec.ts`.
Les deux contextes de navigation représentent l’administration et la famille.
Le test isolé `node tests/transfer-proof.node.mjs` contrôle également le traitement des images sans connexion à une base.
Arrêter le simulateur avec `Ctrl+C` à la fin. Les données restent en mémoire.

`tests/workshops.sql`, `tests/series.sql`, `tests/planning.sql`, `tests/suppression.sql`,
`tests/gestion.sql`, `tests/bank-settings.sql`, `tests/live-proof.sql` (avant la migration des justificatifs) et `tests/transfer-proofs.sql` (après),
`tests/payment-confirmation.sql` et `tests/course-details.sql` (après la dernière migration)
contrôlent les règles de réservation dans une base locale jetable
contenant les schémas du Studio et un administrateur fictif. Chaque script s’exécute dans
une transaction annulée à la fin. Ne jamais les lancer sur les bases hébergées.

## Organisation

- `app/` : routes, layout et styles globaux.
- `components/` : sections, avec leurs styles dans des CSS Modules.
- `components/ui/` : conteneur et titre de section partagés.
- `components/cards/` : cartes de cours et d'articles.
- `components/navigation/` : menu mobile avec dialogue natif accessible.
- `data/` : contenu typé et navigation commune.
- `hooks/` : logique React de navigation et de présentation.
- `tests/` : tests Playwright des routes, du responsive, du menu, du planning et des inscriptions.
- `docs/SUIVI-CORRECTIONS.md` : état de chaque point de la revue.

Les composants gardent le JSX, les fichiers `.module.css` portent leurs styles,
et les données sont séparées. Les imports CSS sont locaux aux composants.
L’accueil et les carnets utilisent un fond blanc légèrement grisé, des touches
pastel et des titres en Fraunces et Caveat. Les boutons partagent le style de
`components/ui/ActionLink.module.css`. Le bento et ses illustrations se trouvent
dans `components/atelier/`. Les fiches du blog et des cours restent entières et
se lisent sans agrandissement. Déclarer les images du composant `Illustration`
dans `data/illustrations.ts` pour préserver leurs proportions.

Les intitulés et les destinations du menu sont définis dans `data/navigation.ts`.
À chaque nouvelle destination, associer une illustration dans `MobileMenu.tsx`.
Le contrôle des types signale tout motif manquant.

`useHeaderHeight` réserve la hauteur réelle de l’en-tête après redimensionnement,
chargement des polices et changement de taille du texte. Une marge de confort
sépare le menu du lien retour. Le nom du studio reste lisible sur petit écran ;
le menu peut passer sur une deuxième ligne lorsque le texte est agrandi.

`data/site.ts` centralise l’adresse confirmée par l’association : Rue Sous les
Vignes 8, boîte 1, 4101 Seraing, Belgique. `data/about.ts` contient la mission et
la présentation de l’équipe. `data/faq.ts` reprend les réponses fréquentes.
Les métadonnées, les URL canoniques, le sitemap et les données structurées de
l’association relient ces pages. Aucun classement dans Google n’est garanti.

Les treize pages connues ont un titre, une description propre et une adresse
canonique, vérifiés dans les tests de rendu. Les descriptions SEO des cours sont
distinctes de leurs courtes présentations affichées. Le site utilise un H1 par
page, des liens internes, des textes alternatifs pour les illustrations et des
contenus locaux liés à Seraing. `robots.txt` référence le sitemap.

Ces éléments préparent le référencement ; ils ne confirment pas l’indexation.
Un aperçu Vercel protégé n’est pas une version publique à référencer. Après
fusion et mise en production, il reste à contrôler l’accès public, les URL du
sitemap sur le domaine retenu, l’indexation dans Google Search Console et les
performances réelles (Core Web Vitals). Ces contrôles externes ne sont pas
remplacés par les tests du code.

Les mentions légales indiquent la publication aux Annexes du Moniteur belge du
21 août 2026, d’après les renseignements fournis. L’association doit maintenir
ces renseignements à jour et préciser ses
modalités de conservation des correspondances et des inscriptions.
Les inscriptions sont stockées dans le schéma privé `studio_classes` de Supabase.
Les séances passées disparaissent du planning administrateur après 30 jours.
Ce filtre ne supprime aucune donnée. Définir les délais et la procédure de
suppression avec l’association avant les premières inscriptions réelles.

Les tests nécessitent un build (`npm run check`). En CI, Chromium est installé
automatiquement. Pour utiliser un navigateur déjà installé, renseigner la variable
`PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` avec le chemin de son exécutable.

La règle `overrides` de `package.json` impose à Next le PostCSS corrigé déjà
utilisé par le projet. La compilation et l'audit doivent être relancés après
toute mise à jour de Next ou de PostCSS pour vérifier cette compatibilité.
