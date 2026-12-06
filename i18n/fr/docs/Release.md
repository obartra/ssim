<!-- i18n source=2904321ba85d -->

# Publier SSIM.js

La CI est en lecture seule et ne peut pas publier. Les publications passent par
`.github/workflows/release.yml`, qui ne s’exécute que sur déclenchement manuel depuis la
branche par défaut. Ce workflow vérifie que la version demandée correspond à celle
enregistrée dans le dépôt, refuse d’envoyer une préversion vers `latest`, exécute tous les contrôles de la page
[Validation](Validation.md), puis publie avec provenance via la publication de confiance de npm.
Aucun jeton npm à longue durée de vie n’existe.

## Avant le déclenchement

1. Enregistrez dans un commit la version de `package.json` et son entrée de changelog.
2. Lancez la vérification locale à blanc. Elle n’envoie aucune requête réseau et ne publie rien :

   ```sh
   RELEASE_VERSION=<version> RELEASE_TAG=latest npm run release:check
   npm pack --dry-run
   ```

3. Relisez la liste des fichiers empaquetés, les source maps, les déclarations de types et les
   mentions de tiers.
4. Régénérez tout rapport dont les entrées ont changé : `npm run bundle:size`,
   `npm run benchmark:algorithms`, `npm run benchmark:libraries`,
   `npm run benchmark:accuracy`.

## Après la publication

La page npm affiche le README de l’archive publiée ; les modifications du README n’arrivent donc
sur npm qu’avec une nouvelle version. Les images du README se chargent depuis la branche `master` ;
fusionnez donc avant de publier.

## Configuration initiale

- L’environnement GitHub `npm` est limité à `master`. Le workflow vérifie aussi qu’il s’exécute
  sur la branche par défaut, et exige une version et une étiquette de distribution explicites.
- La publication de confiance de npm est configurée pour le propriétaire `obartra`, le dépôt
  `ssim`, le workflow `release.yml` et l’environnement `npm`. Elle exige npm 11.5.1 ou plus récent
  et Node 22.14 ou plus récent ; la vérification locale contrôle la version de la CLI. Voir
  [la publication de confiance de npm](https://docs.npmjs.com/trusted-publishers/).
- Le modèle optionnel de relecteur dans `.github/release-environment.json` ajoute `obartra` comme
  relecteur, avec auto-approbation autorisée. Avec un relecteur obligatoire, une publication
  déclenchée attend l’approbation avant d’exécuter ses contrôles et de publier.
