<!-- i18n source=83cf28d2e2a5 -->

# Journal des modifications

La version 5 remet SSIM.js en maintenance active, avec deux objectifs : reproduire
fidèlement les résultats de référence des auteurs, et proposer une alternative rapide dont les
compromis sont clairement documentés.

## 5.0.1 — 2026-12-05

**Nettoyage des algorithmes :** supprime les trois anciens algorithmes. Gaussian et Weber
gardent le comportement amélioré de 5.0.0.

### Deux algorithmes, chacun avec son usage

- **Gaussian** reste l’algorithme par défaut : utilisez-le pour la fidélité à la référence SSIM des auteurs.
- **Weber** reste l’alternative rapide à boîtes denses : utilisez `{ ssim: 'weber' }`.
- **Suppression de `fast`, `original` et `bezkrovny`** de l’option publique d’algorithme,
  des types TypeScript, des noyaux distribués et du bac à sable. Ces anciennes implémentations
  avaient été reprises par erreur dans 5.0.0. Cette version corrige cela au sein de la branche 5.x.

Passer un algorithme supprimé lève désormais une `TypeError`. Choisissez Gaussian ou Weber et
recalibrez vos seuils : les algorithmes ne sont pas interchangeables. Les options de
prétraitement distinctes `downsample: 'fast'`, `downsample: 'original'` et
`rgb2grayVersion: 'original'` restent prises en charge.

### Plus petit, sans modifier les algorithmes conservés

- Gaussian et Weber gardent leurs scores et leurs cartes locales de 5.0.0. Des comparaisons exactes
  avec le paquet 5.0.0 publié couvrent 108 combinaisons d’algorithmes,
  de tailles de fenêtre, de modes de niveaux de gris, de sous-échantillonnage et de sortie de carte.
- La suppression des noyaux inutilisés réduit le cœur ESM complet de **4.91 à
  3.92 KiB gzip**. Les deux points d’entrée publics n’ont toujours aucune dépendance d’exécution.
- Les anciennes implémentations restent figées comme jeux de test de recherche réservés au développement.
  Les mesures antérieures restent ainsi reproductibles sans distribuer ces algorithmes.

### Documentation et bac à sable

- Retour des images de comparaison du README et raccourcissement du parcours de démarrage.
- Le bac à sable interactif passe en premier sur GitHub Pages, avec un guide du développeur,
  une introduction progressive, et des éléments de recherche et de validation plus approfondis.
- Le contenu utile du wiki a migré vers le site ; les anciennes pages du wiki renvoient vers leurs
  remplaçantes. Ajout de ce journal des modifications pour réunir les changements de chaque version au même endroit.

### Migration

**Depuis 5.0.0 :** si vous utilisez Gaussian, l’algorithme par défaut, ou si vous
sélectionnez explicitement Weber, cette correction ne demande aucune modification du code
ni des seuils. Leurs scores et leurs cartes sont inchangés.

Si vous aviez sélectionné `fast`, `original` ou `bezkrovny`, choisissez explicitement
l’un des algorithmes pris en charge :

```js
// Before: a removed algorithm
ssim(before, after, { ssim: 'fast' })

// After: author-reference fidelity
ssim(before, after, { ssim: 'gaussian' })

// Or: the faster dense-box alternative
ssim(before, after, { ssim: 'weber' })
```

Les noms supprimés lèvent désormais une `TypeError` ; ce ne sont pas des alias. Relancez des
comparaisons représentatives et recalibrez les seuils après avoir changé d’algorithme. Gardez
`map: true` si vous utilisez une carte locale.

Les options de prétraitement `downsample: 'fast'`, `downsample: 'original'` et
`rgb2grayVersion: 'original'` restent prises en charge. Ne renommez pas ces options.

### Plus d’informations

Consultez le [guide de migration](docs/Migration.md) et le [guide des algorithmes](docs/Algorithms.md).

## 5.0.0 — 2026-12-05

**Améliorations des algorithmes et modernisation.** Cette version prenait encore en charge les
cinq noms d’algorithme ; la suppression des trois anciens choix a eu lieu dans 5.0.1.
Ce travail s’appelait v4 dans la planification initiale, mais npm contenait déjà
4.0.0 et 4.0.1, toutes deux publiées le 27 décembre 2019. Il a donc été publié en v5.
Le paquet 3.5.0 a été publié plus tard, le 12 octobre 2020 ; les numéros de version seuls
ne reflètent pas l’ordre historique de publication. Les anciens paquets 4.x utilisaient
`fast` par défaut et ne proposaient pas d’algorithme Weber. Ils sont distincts de la modernisation
appelée à l’origine « v4 » lors de la passation.

### Fidélité à la référence et améliorations numériques

- Le **profil Gaussian de référence des auteurs devient la valeur par défaut**, à la place de Weber.
  Correction de l’origine historique du sous-échantillonnage par boîte paire,
  et ajout des coefficients de niveaux de gris compatibles MATLAB pour le pipeline de référence.
- Optimisation du filtrage gaussien avec un filtrage symétrique et séparable pour les fenêtres impaires,
  et un noyau direct pour les fenêtres paires, en conservant la taille de fenêtre demandée.
- Amélioration de Weber avec de larges tampons de moments glissants et une agrégation des lignes compensée.
  Les sommes en Float64 corrigent le dépassement des entiers signés 32 bits pour les grandes fenêtres, tout en conservant
  la quantification existante des moments. Par exemple, une comparaison d’images constantes avec une
  fenêtre de 182×182 renvoie maintenant environ **0.801893**, au lieu de **−0.000362**.
- Validation du profil de référence sur **1,167 scores LIVE/IVC publiés**, avec
  une erreur maximale sur le score moyen de **8.17e-14**, et reproduction des corrélations de rang des auteurs
  avec les notes subjectives. Ces résultats de validation sont propres aux jeux de données,
  et ne garantissent pas l’accord avec le jugement humain pour toute image ou application.

### Changements d’API et de plateforme

- Le résultat ne contient **que le score par défaut** ; demandez `{ map: true }` pour obtenir une carte SSIM locale.
  Cela évite d’allouer une carte complète quand seul le score moyen est nécessaire.
- Builds ESM, CommonJS, déclarations TypeScript et build simple exposant une variable globale pour navigateur.
  Les fonctions de chargement d’images pour navigateur se trouvent dans le point d’entrée distinct `ssim.js/browser`.
- **Node 22.14+** ou un navigateur moderne est requis. Retrait du chargement AMD, des transformations
  pour anciens navigateurs et des fonctions internes privées.
- Validation des dimensions d’image, des tampons d’octets RGBA et des options avant le calcul ;
  les entrées mal formées et les valeurs non prises en charge produisent des erreurs explicites.
- Remplacement des outils de compilation et de test obsolètes par une compilation moderne, des tests Node natifs,
  des vérifications dans les navigateurs et une validation reproductible de la compatibilité et de la référence.
  Rétablissement des publications via GitHub Actions avec la provenance npm.

**Mise à niveau depuis 3.x :** les scores par défaut peuvent changer. Sélectionnez explicitement Weber pour utiliser
l’ancien pipeline par défaut, et ajoutez `map: true` si vous utilisez `ssim_map`.
Les corrections de dépassement pour les grandes fenêtres et l’arrondi en virgule flottante demandent encore de l’attention
quand vous comparez d’anciens résultats. Lisez le [guide de migration](docs/Migration.md).

Le paquet 5.0.0 initial exposait encore cinq noms d’algorithme. Leur suppression relève
de **5.0.1**, ci-dessus ; elle ne faisait pas partie de l’API 5.0.0 publiée.

[Version 5.0.0 publiée](https://github.com/obartra/ssim/releases/tag/v5.0.0)

### Migration

**Depuis 3.5.0 / 3.x :** 5.0.0 améliore les algorithmes et modernise l’API.
Elle ne supprime **pas** `fast`, `original` ni `bezkrovny` ; ces suppressions relèvent de
5.0.1. Passez en revue les changements suivants pour adopter les améliorations de 5.0.0.
**Depuis les anciennes versions 4.0.0 / 4.0.1 :** les changements de plateforme, de carte et d’entrées s’appliquent aussi,
mais suivez les instructions propres à l’algorithme ci-dessous ; ces paquets avaient une
autre valeur par défaut.

| Si votre application…                         | Modification à faire                                                                                                                                                    |
| --------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Utilise l’algorithme par défaut de 3.x        | Choisissez Gaussian pour la fidélité à la référence des auteurs et recalibrez les seuils, ou sélectionnez explicitement Weber pour garder l’ancien pipeline par défaut. |
| Lit `result.ssim_map`                         | Passez `{ map: true }` ; par défaut, le résultat ne contient plus que le score et le temps.                                                                             |
| Sélectionne `fast`, `original` ou `bezkrovny` | Suivez les instructions de 5.0.1 ci-dessus pour installer la version v5 actuelle.                                                                                       |
| Tourne sur une plateforme ancienne            | Passez à Node 22.14+ ou à un navigateur moderne. La sortie ES2022 ne prend pas en charge IE ni les chargeurs AMD.                                                       |
| Importe des fonctions internes privées        | Importez depuis `ssim.js` ou `ssim.js/browser` ; les chemins privés `src/*` et les imports profonds sans extension ne sont pas pris en charge.                          |

#### Depuis les anciennes versions 4.0.0 ou 4.0.1

Les deux paquets de 2019 utilisaient `fast` par défaut et ne prenaient en charge que `fast`, `original` et
`bezkrovny`. Ces trois choix ont été conservés dans 5.0.0 et supprimés dans 5.0.1. Choisissez
Gaussian (fidélité à la référence) ou Weber (vitesse des boîtes denses), et recalibrez vos
seuils. Weber n’est pas un réglage de compatibilité avec l’ancienne valeur par défaut de 4.x.

```js
// After upgrading an old 4.x consumer that needs a local map:
const result = ssim(before, after, { ssim: 'gaussian', map: true })
```

Cela garde les champs score et carte du résultat, pas les valeurs numériques de l’ancien algorithme.
Les points d’entrée et les valeurs par défaut publiés de 4.0.0 et 4.0.1 ont été examinés pour
ces instructions ; aucune garantie générale de parité numérique n’est donnée pour ces versions.

#### Garder le pipeline par défaut et la carte de 3.x

```js
import { ssim } from 'ssim.js'

// Before: 3.x selected Weber and returned a map by default.
const previous = ssim(before, after)

// After: choose both explicitly in v5.
const result = ssim(before, after, { ssim: 'weber', map: true })
console.log(result.mssim, result.ssim_map.data)
```

Si seule la moyenne vous intéresse, omettez `map: true`. Pour adopter le profil Gaussian
conforme à la recherche, utilisez `ssim(before, after)` et recalibrez les seuils sur vos
propres images. Les scores Gaussian et Weber ne sont pas interchangeables.

#### Vérifier les entrées et les imports

Passez des données RGBA décodées dans un `Uint8Array`, un `Uint8ClampedArray` ou un `Buffer` Node,
avec des dimensions entières positives et exactement `width * height * 4` octets.
Les tableaux ordinaires, les fichiers encodés utilisés comme tampons de pixels, les options inconnues et les
valeurs numériques invalides sont rejetés. Les deux images doivent avoir les mêmes dimensions, et
les deux dimensions après sous-échantillonnage doivent valoir au moins `windowSize` (11 par défaut).

Les imports ESM et CommonJS restent pris en charge :

```js
import { ssim } from 'ssim.js' // ESM
// const { ssim } = require('ssim.js') // CommonJS
```

Pour les balises script simples, `dist/ssim.web.js` expose `ssim.ssim(...)` en variable globale ;
remplacez le chargement AMD par ce script ou par un import ESM. Les fonctions de chargement d’images
pour navigateur sont disponibles séparément dans `ssim.js/browser`.

#### Revérifier les hypothèses numériques

Weber, sélectionné explicitement, conserve l’ancien pipeline par défaut, mais ne promet pas
une parité au bit près avec chaque résultat de 3.x. Les sommes larges corrigent le dépassement
pour les grandes fenêtres (par exemple, une comparaison d’images constantes en 182×182 passe d’environ
−0.000362 à 0.801893), et l’agrégation optimisée peut modifier l’arrondi du dernier bit.
La nouvelle valeur par défaut Gaussian corrige aussi le prétraitement de référence et peut modifier
nettement les scores. Validez les seuils au lieu de supposer que les anciennes valeurs restent valables.

Pour le développement du dépôt, utilisez `npm ci` au lieu de Yarn Classic, ainsi que les scripts
de compilation et de test actuels. Le paquet publié n’impose toujours aucune dépendance d’exécution à ses utilisateurs.
