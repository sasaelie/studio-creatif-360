# StudioCreatif360 · Accueil et inscription

Étude ouverte le 15 décembre 2026 à partir de la branche `feat/accueil-cours-seraing`, révision `a84b43dc525bbaa9e580dea5cfcf5676b7a41d47`.

## À qui s’adresse l’accueil

Un parent ou un adulte débutant doit pouvoir identifier les cours de couture à Seraing, près de Liège, comparer les prix et poser une question avant de choisir une séance. Chaque groupe accueille cinq personnes au maximum. Seuls les cours pour débutants sont annoncés à 20 € pour les enfants et 30 € pour les adultes. Au premier cours, tout le matériel est fourni, machine comprise. Les autres ateliers affichent le tarif saisi par l’organisateur. [Les données du studio](../data/site.ts) font foi pour l’affichage.

## Choix confirmés

- Garder le logo et les fiches originales du studio dans leurs proportions. Aucun visuel extérieur sans validation. Préserver le rose poudré `#EDC9D4`, le blanc grisé `#F7F7F7`, les ombres grises douces et le vert sapin par touches. Le texte reste opaque sur le verre.
- Présenter l’offre, les tarifs, le contact et la réservation dès le premier écran mobile. Les fiches défilent horizontalement et ouvrent leurs pages dédiées. Le calendrier vient ensuite, puis le récit de l’atelier et les questions fréquentes. Éviter les répétitions.
- Maintenir le contact par e-mail tant que le studio n’a pas renseigné de numéro WhatsApp valide. Ne jamais afficher une adresse d’administration à la place du contact public. Afficher « Bientôt disponible » en rouge pour les cours en ligne, avec les programmes et les tarifs indicatifs. Garder la fiche du patron dans les cours et hors du récit de l’accueil.
- Garder l’administration du studio et les réservations dans des projets séparés. Aucune inscription élève obligatoire n’a été demandée.

## Parcours et situations à tester

Depuis l’accueil, le choix d’une séance conduit à [la section du calendrier](../components/Programs.tsx). La [navigation](../data/navigation.ts) donne aussi accès à la page de réservation dédiée. Si le module ne charge pas, conserver son lien de secours et la possibilité de revenir à l’offre. Distinguer accès aux dates, demande envoyée et place confirmée. L’intégration de démonstration ne prouve aucune réservation réelle.

Un glissement horizontal déplace les fiches sans ouvrir de page. Un appui volontaire ouvre la bonne fiche. Un geste annulé laisse la page en place. Prévoir les flèches et le clavier, un focus visible, un retour simple et le respect de la réduction des animations.

## Décisions ouvertes

La place de la devise, la composition de l’accueil, la famille de caractères des titres et le bordeaux `#710920` restent à valider. Les comparer avec les mêmes contenus et images. Le choix d’une piste graphique n’autorise pas à modifier le service de réservation ni à publier le site.

Le [registre de l’étude de l’accueil](etudes/accueil.json) décrit les trois compositions, leurs sources et les limites des contrôles sur maquette.

## Critères d’acceptation

- À 390 × 844 px, lire la ville, les deux tarifs, la capacité et les actions sans défiler. Échec si le menu recouvre un titre ou si le contact disparaît.
- Sur petit écran ou en texte agrandi, laisser les actions passer sur deux lignes dès que nécessaire. À 320 px, une rangée fixe coupe le lien de contact de la maquette 02. Garder les deux actions accessibles sans réduire le texte.
- Contrôler le rendu de 320 à 1 440 px, le zoom à 200 %, les textes longs, les accents et l’euro. Seul le bandeau de fiches peut défiler horizontalement. Contrôler le contraste sur les fonds réellement affichés.
- Vérifier le nom accessible des liens du logo, les équivalents textuels des visuels et la navigation au clavier et au toucher. Distinguer émulation et appareil réel.
- Conserver un H1 local pertinent, les titres et descriptions propres aux pages, les liens, les URL canoniques, les données structurées et le plan du site. Mesurer l’indexation séparément.
- Avant ouverture des réservations réelles, contrôler la réception effective des demandes et la concordance des tarifs, des groupes, des horaires et du lieu dans le calendrier.
