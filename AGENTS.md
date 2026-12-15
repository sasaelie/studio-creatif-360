# Travailler sur StudioCreatif360

Lire [le brief](docs/BRIEF.md) et les consignes du mandat actuel. Vérifier la branche, le dernier commit et les modifications locales. Préciser le résultat attendu, un exemple d’échec et le contrôle prévu. Une demande de comparaison visuelle reste une étude jusqu’au choix du studio.

## Démarrage avec le Toolkit

- Utiliser le clone privé autorisé du Toolkit, séparé du site. Lire ses instructions et son guide de démarrage. Contrôler les compétences déjà en place, leur provenance et les éventuels verrous avant toute installation.
- Pour reprendre l’étude de l’accueil, la révision retenue est `2d2a7ac0b7613952b1dd8f90c35758f086182c38`. Depuis le clone du Toolkit, avec `STUDIO` défini comme chemin absolu de ce dépôt, contrôler la sélection de référence avec la commande ci-dessous.

```sh
python3 -B scripts/install-skills.py --project "$STUDIO" \
  --revision 2d2a7ac0b7613952b1dd8f90c35758f086182c38 --check \
  research-engineering testing ui-ux-design typography color-theory design-systems \
  accessibility reference-analysis seo security interaction-design
```

- Sur un nouveau poste, installer seulement les compétences utiles absentes en reprenant la commande sans `--check` avec leurs noms. Préserver les dossiers divergents. Refaire le contrôle, vérifier leur découverte dans le client cible et lire les fiches utiles à la mission. Garder les fichiers privés sous `.agents/`, hors de Git et des livraisons.
- Pour une étude visuelle, comparer la même offre sur téléphone et ordinateur, y compris sans animation. Distinguer les préférences du studio, les observations mesurées et les points encore à tester. Conserver les preuves d’usage et les sources dans le suivi privé.

## Intervention et vérification

1. Annoncer les fichiers à créer ou modifier et leur rôle avant chaque intervention. Pour un défaut, nommer le fichier et la fonction ou la ligne, puis expliquer la cause avant la correction.
2. Limiter le changement au bloc concerné. Séparer contenu, composants, styles et logique. Conserver les chemins compatibles avec le développement local et le déploiement.
3. Traiter les données absentes et les échecs de chargement. Journaliser les erreurs sous la forme `[fichier > fonction] description + valeur`, en masquant les informations privées.
4. Tester chaque étape selon le [README](README.md). Pour une modification de code, exécuter les vérifications et les tests concernés. Signaler les simulations, les limites et toute régression. Proposer un message de commit court. Respecter le périmètre de publication demandé.
