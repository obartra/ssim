<!-- i18n source=e7a958bb10ff -->

# Comment SSIM.js est vérifié

Chaque version passe les mêmes contrôles. Chacun d’eux, ci-dessous, indique sa référence de
comparaison et la commande pour le lancer.

## Scores publiés

`npm run validate:reference` note chaque paire d’images pour laquelle les auteurs de SSIM ont publié
des résultats : 982 enregistrements LIVE et 185 images IVC. Les 1,167 scores Gaussian doivent
concorder avec les valeurs publiées à 10<sup>−10</sup> près. Le maximum mesuré est de
8.17 × 10<sup>−14</sup>. Les empreintes des fichiers sources et l’ordre des notes sont vérifiés avant
le décodage de la moindre image. [Fidélité à la référence](Reference-fidelity.md) décrit la méthode et
donne le rapport brut.

## Formules indépendantes

La suite de tests unitaires calcule les valeurs attendues sans utiliser la bibliothèque :

- Une image constante a un terme de luminance de forme fermée. Il est vérifié pour de petites
  fenêtres et pour des fenêtres de 181, 182 et 256 pixels, où les sommes larges risquent de déborder.
- Un damier à contraste inversé a un score négatif que l’on peut calculer à la main. Il est vérifié
  à chaque position de la carte, pour des fenêtres gaussiennes paires et impaires.
- Les moments locaux sont recalculés directement pour chaque fenêtre et comparés aux
  implémentations séparable et à sommes glissantes, sur des entrées fractionnaires et des images rectangulaires.
- La conversion compacte en niveaux de gris est vérifiée pour les 16,777,216 couleurs RGB.

`npm test` lance 89 tests. `npm run test:coverage` exige une couverture de 100% des lignes, des
branches et des fonctions du cœur, mesurée par V8 sur les fichiers compilés.

## Corpus de régression Weber

`npm run validate:corpus` compare les scores Weber et les cartes complètes à une version de
référence figée, sur des paires d’images indexées, à 10<sup>−12</sup> près. La CI lance un ensemble
stratifié de 269 paires. Le workflow de publication ajoute `--all-live` et lance les 1,201 paires :
982 LIVE, 195 IVC et 24 paires de rapports d’aspect variés, soit 190,615,194 valeurs de carte au total.
Les plus grands écarts mesurés sont de 2.2 × 10<sup>−16</sup> sur une valeur de carte et de
1.8 × 10<sup>−14</sup> sur un score moyen. La commande refuse d’écrire un rapport si le bundle
compilé change pendant son exécution.

## Navigateurs

`npm run test:browser` exécute les builds ESM et script dans Chromium, Firefox et WebKit via
Playwright. Les scores et les cartes complètes doivent concorder entre moteurs à
10<sup>−12</sup> près. La même exécution lance tels quels les exemples du guide pour le navigateur,
le worker et le chargeur. WebKit est le moteur de Safari, pas Safari lui-même : `npm run test:safari`
pilote Safari sur macOS, et la CI le lance sur cette plateforme.

## Le paquet publié

`npm run test:package` empaquette la bibliothèque, installe l’archive dans un projet vide et
l’importe en ESM, en CommonJS et via un bundler. Il exécute aussi tel quel le démarrage rapide
du README. La CI répète ce contrôle sur Node 22, 24 et 26, ainsi que sur Windows et macOS.

## Rapports

Les scripts qui écrivent des chiffres dans la documentation recalculent d’abord chaque médiane et
chaque agrégat à partir des échantillons bruts, et s’arrêtent si le bundle, les entrées ou le
harnais de test ont changé depuis l’exécution. Des tests altèrent volontairement les rapports
enregistrés, en supprimant des échantillons, en changeant des empreintes et en relâchant des
tolérances, et exigent que chaque rapport altéré soit rejeté.

## Le site

`npm run test:site` construit chaque page, vérifie chaque lien local, ancre et ressource, puis
pilote dans un navigateur le bac à sable, l’explorateur, le tableau de précision et la
comparaison de vitesse.
`npm run test:demo` exécute le worker du banc d’essai sur le bundle compilé.

## Tout lancer

```sh
npm ci
npm run lint
npm run build
npm run typecheck
npm test
npm run test:coverage
npm run test:package
npx playwright install --with-deps chromium firefox webkit
npm run test:browser
npm run test:site
```
