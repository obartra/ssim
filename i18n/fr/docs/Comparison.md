<!-- i18n source=eac0d124d350 LIBRARY_SPEED=b8d36ff53610 -->

# Vitesse face aux autres bibliothèques SSIM

SSIM.js est chronométré face aux autres bibliothèques SSIM JavaScript d’usage courant,
ainsi que face à ses propres versions antérieures. Chaque bibliothèque reçoit les mêmes pixels
décodés et renvoie son score SSIM moyen sur des fenêtres 11×11. La [page d’accueil](https://obartra.github.io/ssim/#speed-section) affiche
ces chiffres et relance la mesure dans votre navigateur.

## Résultats

<!-- LIBRARY_SPEED:START -->

| Bibliothèque                       | Type                            | Capture d’écran 1920×1080 | Photo 1024×768 | Vignette 256×256 |
| ---------------------------------- | ------------------------------- | ------------------------: | -------------: | ---------------: |
| SSIM.js Weber                      | SSIM à boîtes                   |                      18.2 |           5.97 |             1.03 |
| SSIM.js Gaussian                   | SSIM gaussien                   |                      26.4 |           17.7 |             4.58 |
| @blazediff/ssim Hitchhiker’s, mean | SSIM par blocs                  |                      67.5 |           22.0 |             1.77 |
| image-ssim                         | SSIM par blocs                  |                      92.9 |           13.9 |            0.938 |
| @blazediff/ssim Gaussian           | SSIM gaussien                   |                       135 |           48.6 |             10.7 |
| ssim.js 4.0.1                      | Versions antérieures de SSIM.js |                       515 |            107 |             21.9 |
| ssim.js 3.5.0                      | Versions antérieures de SSIM.js |                       540 |            105 |             13.8 |

Médiane en millisecondes pour une comparaison, du plus rapide au plus lent sur la première paire d’images. Enregistré le 2026-12-05 avec Node 22.23.5 sur Intel Xeon Processor @ 2.30GHz. Versions : ssim.js 5.0.1, @blazediff/ssim 2.0.0, image-ssim 0.2.0, ssim.js, versions antérieures 3.5.0 et 4.0.1.

<!-- LIBRARY_SPEED:END -->

[Rapport brut](benchmarks/library-speed.json), avec le score de chaque bibliothèque sur chaque
paire d’images, les empreintes des entrées et le nombre d’échantillons.

## Quelles bibliothèques

Une bibliothèque est incluse quand npm en a enregistré au moins 1,000 téléchargements en une
semaine. Pour la semaine du 28 novembre au 4 décembre 2026 :

| Paquet          | Téléchargements hebdomadaires | Incluse                  |
| --------------- | ----------------------------: | ------------------------ |
| image-ssim      |                     7,728,846 | Oui                      |
| ssim.js         |                     1,480,112 | Oui, avec 3.5.0 et 4.0.1 |
| @blazediff/ssim |                        51,553 | Oui, dans ses deux modes |
| @4bitlabs/ssim  |                            15 | Non                      |
| ssim-ts         |                            11 | Non                      |
| ssim-grey       |                             6 | Non                      |

Deux types d’outils sont exclus, quel que soit leur usage :

- Les outils de différence de pixels comme pixelmatch. Ils comptent les pixels modifiés, ce
  qui est une autre tâche ; leurs temps ne disent donc rien sur le SSIM. L’[étude des applications](Applications.md)
  compare ce que détecte chaque type d’outil.
- Les liaisons natives et les builds WebAssembly. Ce sont du code compilé, avec leurs propres
  contraintes d’installation et de plateforme. Cette page compare du JavaScript avec du JavaScript.

## Comment lire ces chiffres

Les bibliothèques calculent trois types de SSIM.

| Type           | Fenêtres                                                               | Lignes                                     |
| -------------- | ---------------------------------------------------------------------- | ------------------------------------------ |
| SSIM gaussien  | Pondérées, 11×11, la configuration publiée par les auteurs             | SSIM.js Gaussian, @blazediff/ssim Gaussian |
| SSIM à boîtes  | Uniformes, à chaque position                                           | SSIM.js Weber                              |
| SSIM par blocs | Uniformes, sans recouvrement, donc beaucoup moins nombreuses par image | image-ssim, @blazediff/ssim Hitchhiker’s   |

- Chaque ligne est un SSIM moyen sur des fenêtres 11×11. Les autres options gardent les valeurs
  par défaut de chaque bibliothèque. Les deux algorithmes de SSIM.js et @blazediff/ssim Gaussian
  réduisent une grande image avant de la noter, comme le recommandent les auteurs de SSIM. Les
  bibliothèques par blocs notent la pleine résolution, bloc par bloc.
- Le mode Hitchhiker’s de @blazediff/ssim agrège par défaut selon la variation : il renvoie
  `1 - stddev/mean` des scores locaux, ce qui est une autre statistique. Ici, il tourne
  avec `covPooling: false`, sa propre option pour une moyenne simple, afin de comparer ce qui est
  comparable. Sur les images des auteurs, son agrégation par défaut suit mieux les notes humaines
  que sa moyenne : 0.931 contre 0.928 sur LIVE, et 0.844 contre 0.808 sur IVC. Le
  [rapport de précision](benchmarks/library-accuracy.json) enregistre les deux réglages.
- Un temps plus court ne rend pas deux scores interchangeables. Des fenêtres différentes donnent
  des nombres différents. [Choisir un algorithme](Algorithms.md) présente le compromis mesuré
  entre Gaussian et Weber.
- ssim.js 3.5.0 calcule ce qui s’appelle aujourd’hui Weber et renvoie les mêmes scores. ssim.js 4.0.1
  calcule une version antérieure de Gaussian, dont les scores diffèrent légèrement de ceux d’aujourd’hui.

## Précision

Les mêmes bibliothèques, avec les mêmes réglages, notent aussi les 1,167 paires d’images pour
lesquelles les auteurs de SSIM ont publié des résultats. `npm run benchmark:accuracy` enregistre l’écart
de chacune par rapport aux scores publiés et la façon dont chacune suit les notes humaines sur LIVE et IVC.
La [page d’accueil](https://obartra.github.io/ssim/#accuracy) affiche le tableau, et le
[rapport brut](benchmarks/library-accuracy.json) contient tous les chiffres.
[Fidélité à la référence](Reference-fidelity.md) explique pourquoi SSIM.js Gaussian concorde.

## Méthode

- Entrée : des pixels RGBA décodés déjà en mémoire, identiques pour chaque bibliothèque. Les
  imports, le décodage des images et le démarrage du processus sont hors du chronomètre.
- Trois paires d’images, construites par calcul pour que Node et chaque navigateur chronomètrent
  les mêmes pixels : une capture d’écran 1920×1080 avec un seul contrôle modifié, une image de
  type photo en 1024×768 dont chaque pixel change, et une vignette 256×256 dont chaque pixel change.
- Chaque bibliothèque tourne dans un nouveau processus à chaque tour, et l’ordre change d’un tour
  à l’autre. Les appels sont d’abord préchauffés, puis échantillonnés par lots d’environ 8 ms. Le
  chiffre retenu est la médiane de tous les échantillons.
- Une seule machine et trois paires d’images ne décrivent pas tous les appareils ni toutes les
  charges de travail. Lancez la mesure sur la vôtre.

## Reproduire

```sh
npm ci
npm run build
npm ci --prefix benchmarks/libraries
npm run benchmark:libraries
```

Les bibliothèques sont figées dans `benchmarks/libraries` et ne sont jamais livrées dans le paquet npm.
Les paires d’images se trouvent dans `demo/speed-fixtures.mjs` et les adaptateurs dans
`demo/speed-adapters.mjs`. Le site et ce rapport partagent ces deux fichiers.
