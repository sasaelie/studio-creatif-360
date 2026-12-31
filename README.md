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

Sur l’accueil, `#activites` relie le carnet de couture aux trois ateliers en projet
(dessin, tufting, flocage). Leurs dates et tarifs restent à définir.
Les cours en ligne présentent leur programme et la mention « Bientôt disponible ».

L’accueil (`#programme`) et `/reservation` utilisent tous deux
`components/reservation/Seances.tsx`. Une demande réserve une place dans une séance
collective de couture. Le responsable légal autorise chaque enfant séparément.
La confirmation est affichée sur place. Il n’y a ni paiement ni e-mail automatique.

Dans le projet Supabase du Studio, installer une fois `supabase/contact-settings.sql`
puis `supabase/workshops.sql`. Les variables serveur `STUDIO_SUPABASE_URL` et
`STUDIO_SUPABASE_PUBLISHABLE_KEY` suffisent pour lire le planning et réserver.
Aucune clé de service n’est nécessaire. Le code choisit les données de démonstration
en local et sur les aperçus Vercel. Seul un déploiement de production utilise
le planning de production. Aucun compte n’est créé à l’installation.

Après activation de l’accès administrateur, ouvrir `/admin/seances` pour publier une
date à l’heure de Bruxelles. Les modèles enfants et adultes préremplissent la durée
et le prix. La capacité est limitée à cinq personnes. Fermer les inscriptions cache
la date tout en conservant les inscrits. Un créneau fermé avec des inscrits reste
occupé. Prévenir la personne avant de retirer définitivement son inscription.

## Modifier les coordonnées depuis son téléphone

L’administrateur ouvre `/admin`, saisit son mot de passe Supabase Auth et peut
enregistrer l’e-mail public, un numéro WhatsApp au format international et une
précision de contact. Laisser WhatsApp vide propose l’e-mail aux visiteurs.
Une session dure au maximum 30 minutes. Les élèves peuvent consulter les cours
et réserver une place sans compte sur ce site.

Pour activer l’accès, vérifier la référence du projet dédié au Studio. Dans Supabase Auth,
préparer le compte administrateur avec une adresse vérifiée, puis inscrire son
identifiant utilisateur (UUID) dans `studio_private.contact_admins.user_id`.
La base limite les modifications à cette liste. Le formulaire ne crée pas de comptes.

Configurer les variables serveur `STUDIO_SUPABASE_URL`,
`STUDIO_SUPABASE_PUBLISHABLE_KEY` et `STUDIO_ADMIN_EMAIL` sur Vercel pour
l’environnement concerné, puis redéployer. L’adresse de connexion est distincte
de l’e-mail public. Les coordonnées de prévisualisation et de production ont
chacune leur fiche. Un enregistrement met à jour les pages publiques de son
environnement. En cas de conflit entre deux onglets, relire la fiche affichée.

### Tester l’administration en local

Le simulateur conserve les contacts et les sessions en mémoire jusqu’à son arrêt.
Avec Node 24, après `npm ci` et `npx playwright install chromium`, créer à la
racine du dépôt un fichier `.env.studio-qa` avec ces valeurs fictives. Git ignore ce fichier.

```dotenv
STUDIO_TEST_ADMIN_LOCAL=1
STUDIO_SUPABASE_URL=http://127.0.0.1:3388
STUDIO_SUPABASE_PUBLISHABLE_KEY=sb_publishable_studio_qa_local
STUDIO_ADMIN_EMAIL=admin@example.test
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
```

Le scénario vérifie la connexion, la publication des coordonnées, un conflit
entre deux onglets, le retrait de WhatsApp et la déconnexion. Arrêter le
simulateur avec `Ctrl+C` dans le premier terminal pour effacer les données d’essai.

### Tester les réservations sur des données fictives

Après `npm run check`, utiliser deux terminaux distincts à la racine du projet.
Dans chacun, définir uniquement les valeurs de simulation ci-dessous (shell POSIX).

```sh
export STUDIO_E2E=1 CI=1 VERCEL_ENV=preview STUDIO_ADMIN_EMAIL=admin@example.test
export STUDIO_SUPABASE_URL=http://127.0.0.1:37391
export STUDIO_SUPABASE_PUBLISHABLE_KEY=studio-local-publishable
```

Dans le premier, lancer `node tests/fixtures/studio-api.mjs`.
Dans le second, lancer `npm run test:e2e -- --project=mobile --workers=1 tests/reservation.spec.ts`.
Les deux contextes de navigation représentent l’administration et la famille.
Arrêter le simulateur avec `Ctrl+C` à la fin. Les données restent en mémoire.

`tests/workshops.sql` contrôle les règles de réservation dans une base locale jetable
contenant les schémas du Studio et un administrateur fictif. Le script s’exécute dans
une transaction annulée à la fin. Ne jamais le lancer sur les bases hébergées.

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
Le fond mélange le rose poudré `#edc9d4` et le blanc neutre `#f7f7f7` dans un dégradé
diagonal continu. Les couleurs et les ombres sont centralisées dans les variables
`--studio-*` de `app/globals.css`. Panneaux, en-tête et fiches utilisent des ombres
gris doux à faible opacité ; le voile du menu ouvert utilise le même blanc neutre grâce à une
variable distincte. Le vert foncé sert aux boutons et à certains
titres, sans nappe verte dans le décor. La mission et son illustration partagent
un panneau. L’accueil n’affiche pas le catalogue ou les articles : un accès unique
conduit à chaque page dédiée, où les entrées sont séparées par de simples lignes.

`GlassSurface.module.css` centralise la transparence (24 % de blanc), le flou,
les bordures et les ombres des panneaux. Un fond opaque est conservé pour les
navigateurs qui ne prennent pas en charge le flou. Les images originales sont
affichées entières et ne déclenchent aucune ouverture au clic. Leurs dimensions
proviennent des imports statiques de `data/illustrations.ts` ; un nouveau visuel
doit y être enregistré. Les coins des fiches sont arrondis, avec une fine bordure
blanc neutre et une ombre gris doux légère. Leur contenu n’a pas été retouché.
La typographie manuscrite est réservée aux grands titres. Les pages illustrées
utilisent un fond blanc neutre à 48 % et une marge intérieure unique de 16 px.
Seule la transparence de ce fond est ajustée : textes et images restent opaques.
Les variables `--studio-off-white` et `--studio-off-white-rgb` centralisent cette
teinte sans dominante jaune. L’ancien nom de couleur Tailwind `ivoire` reste
disponible pour les classes existantes, avec la valeur neutre `#F7F7F7`.

`useHeaderHeight` réserve la hauteur réelle de l’en-tête après redimensionnement,
chargement des polices et changement de taille du texte. Une marge de confort
sépare le menu du lien retour. Le nom du studio reste lisible sur petit écran ;
le menu peut passer sur une deuxième ligne lorsque le texte est agrandi.

`data/site.ts` centralise l’adresse confirmée par l’association : Rue Sous les
Vignes 8, boîte 1, 4100 Seraing, Belgique. `data/about.ts` contient la mission et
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
