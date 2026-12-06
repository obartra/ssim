<!-- i18n source=552055363e7a REFERENCE_RESULTS=98ba0c6d970a REFERENCE_CONFORMANCE=a4acfbe7450e REFERENCE_OPINION=89d6b1efbc8a -->

# Fidélité à la référence des auteurs de SSIM

L’algorithme par défaut `gaussian` est le profil de la référence des auteurs. Il utilise une
implémentation gaussienne séparable, avec les conventions MATLAB de luminance et de
sous-échantillonnage nécessaires pour reproduire les scores publiés par les auteurs.

```js
import { ssim } from 'ssim.js'
const result = ssim(referenceRGBA, testRGBA, { ssim: 'gaussian' })
```

Ce profil choisit une gaussienne 11×11 de sigma 1.5, des moments de population, K1=0.01,
K2=0.03, L=255, une moyenne sur les fenêtres valides, une luminance arrondie à l’octet compatible
avec MATLAB, et la sélection automatique d’échelle des auteurs. Des options explicites peuvent
remplacer le profil ; ces remplacements changent la référence publiée et les réglages qui
s’appliquent. Le canal alpha est ignoré ; composez les images transparentes avant de les comparer.

`ssim(a, b)` choisit ce profil. `{ ssim: 'weber' }` choisit l’autre algorithme ; voir
[Choisir un algorithme](Algorithms.md).

## Deux conventions décident de la concordance

Les auteurs publient à la fois `ssim_index.m` (une seule échelle) et `ssim.m` (sélection
d’échelle suggérée). Leurs fichiers `ssim.m`, scores LIVE et scores IVC téléchargés sont
identiques octet par octet aux copies versionnées dans ce dépôt ; les empreintes sont
enregistrées dans le jeu de test des auteurs exporté et dans le rapport. Les valeurs publiées
sont des références indépendantes, pas des scores produits par cette bibliothèque.

Deux détails décident si une implémentation les reproduit :

1. L’origine de corrélation de MATLAB pour un noyau de taille paire est `floor((size(h)+1)/2)`,
   en indexation à partir de 1. Pour la moyenne 2×2 utilisée au sous-échantillonnage, le premier
   échantillon couvre les positions 0 et 1. Couvrir -1 et 0 à la place, en réfléchissant -1 au bord,
   décale la phase d’un pixel. Cela peut modifier un score moyen d’environ 0.047 sur LIVE
   et 0.122 sur IVC.
2. Les coefficients de niveaux de gris documentés par MATLAB s’appliquent avant que le résultat
   soit arrondi à l’octet. Arrondir d’abord les coefficients à cinq décimales laisse des écarts plus petits.

La recréation Octave du dépôt, `generate/computed_ssim.mat`, s’écarte des valeurs publiées pour
les mêmes raisons. Concorder avec une recréation ne prouve donc pas la fidélité aux scores publiés.

Sources : [référence et scores publiés des auteurs](https://ece.uwaterloo.ca/~z70wang/research/ssim/),
[article de 2004](https://ece.uwaterloo.ca/~z70wang/publications/ssim.html),
[origine d’imfilter dans MATLAB](https://www.mathworks.com/help/images/ref/imfilter.html),
[coefficients de rgb2gray dans MATLAB](https://www.mathworks.com/help/matlab/ref/rgb2gray.html).

## Pourquoi le filtrage gaussien séparable préserve l’algorithme

Pour la gaussienne isotrope, le poids bidimensionnel normalisé se factorise en
`w(x,y) = g(x) g(y)`. Appliquer un filtre horizontal puis un filtre vertical calcule donc
les mêmes cinq moments pondérés qu’un filtre 2D direct : E[x], E[y], E[x²], E[y²]
et E[xy]. Les deux utilisent la même équation SSIM de population et la même moyenne
arithmétique des scores locaux valides. Cela change la quantité de calcul, pas les poids gaussiens.
L’ordre des sommes en virgule flottante peut changer les derniers bits ; l’identité bit à bit
n’est pas promise. Les tailles gaussiennes paires explicites utilisent le noyau direct, ce qui
conserve la géométrie demandée.

Des tests indépendants sur les moments centrés vérifient chaque position de la carte locale sur
des entrées fractionnaires et des fenêtres paires et impaires. Les vérifications sur les images
publiées testent toute la chaîne RGBA. Le profil conserve aussi le traitement par morceaux des
constantes de stabilité nulles de la référence.

## Reproduction des scores publiés

<!-- REFERENCE_RESULTS:START -->

Les **1,167 comparaisons avec les scores publiés** passent toutes. Le profil Gaussian a une
erreur absolue maximale sur le score moyen de **8.17e-14** et une erreur absolue moyenne de **6.08e-15**.
Il s’agit d’une reproduction numérique à la précision du calcul flottant près, pas d’une égalité bit à bit.

| Profil public             | Erreur absolue moyenne | Erreur absolue maximale |
| ------------------------- | ---------------------: | ----------------------: |
| SSIM.js Gaussian          |               6.08e-15 |                8.17e-14 |
| SSIM.js Weber             |                 0.0240 |                   0.154 |
| BlazeDiff JS Gaussian     |                0.00348 |                   0.121 |
| BlazeDiff Rust Gaussian   |                0.00348 |                   0.121 |
| image-ssim                |                 0.0614 |                   0.306 |
| BlazeDiff, CoV par défaut |                 0.0691 |                   0.933 |

![Erreur de score par rapport à la référence publiée des auteurs](assets/reference-fidelity.svg)

<!-- REFERENCE_RESULTS:END -->

L’index LIVE compte 982 enregistrements, dont 203 enregistrements d’images originales. Les
corrélations subjectives excluent ces originales et utilisent les 779 images dégradées. IVC compte
185 images dégradées ; leur ordre provient de la feuille Sheet2 du fichier MOS.xls d’origine,
vérifié par rapport à chaque valeur MOS fournie, à la précision enregistrée. Aucun score n’a été
réordonné par comparaison avec un résultat SSIM calculé.

Le [rapport de précision brut](benchmarks/author-reference-node24.json) enregistre les empreintes
des entrées encodées et décodées, les options du profil, les empreintes des sources et les résultats image par image.
Les autres bibliothèques utilisent leurs chaînes publiques sur les mêmes octets RGBA décodés ; leurs
réglages sont enregistrés dans les adaptateurs, dont l’empreinte est contrôlée.
Des différences de niveaux de gris, de sélection d’échelle, de pas, de poids et d’agrégation peuvent
expliquer un écart avec le score de référence ; cet écart ne prouve pas à lui seul qu’une bibliothèque concurrente a un bogue.

## Les vérifications analytiques révèlent des contrats d’agrégation différents

Des sondes RGBA opaques en niveaux de gris isolent le comportement d’agrégation de la couleur, de
l’alpha et du décodage des images. Un changement de luminance constant a un SSIM moyen de forme
fermée d’environ 0.801893 ; un damier à contraste inversé a un SSIM moyen négatif.

<!-- REFERENCE_CONFORMANCE:START -->

| Cas analytique            | Gaussian des auteurs | BlazeDiff, CoV par défaut | Même API creuse, agrégation par moyenne |
| ------------------------- | -------------------: | ------------------------: | --------------------------------------: |
| identity                  |             1.000000 |                  1.000000 |                                1.000000 |
| constant-luminance-change |             0.801893 |                  1.000000 |                                0.801893 |
| contrast-reversal         |            -0.996406 |                  1.000000 |                               -0.996270 |

<!-- REFERENCE_CONFORMANCE:END -->

Dans BlazeDiff 2.0.0, version figée, l’agrégation CoV par défaut décrit la dispersion des scores
locaux au lieu de leur moyenne arithmétique. Elle peut donc renvoyer 1 pour ces entrées
non identiques. Configurer la même API publique creuse avec
`{ hitchhikers: { covPooling: false } }` rétablit une agrégation par moyenne ; les petites
différences restantes viennent des poids, du pas et de la précision. C’est une raison concrète
de distinguer les contrats d’agrégation, plutôt que de qualifier chaque résultat de score SSIM
équivalent à la référence ou de déclarer toute la bibliothèque incorrecte.

La suite de régression vérifie aussi analytiquement le résultat négatif exact du damier à chaque
position de la carte, pour des fenêtres 2×2 et 11×11. Aucun écrêtage de score ni aucune note
d’opinion humaine fabriquée n’est introduit.
[Toutes les sondes analytiques](benchmarks/analytical-conformance-node24.json).

## La corrélation avec les notes humaines est une autre question

<!-- REFERENCE_OPINION:START -->

Le profil Gaussian reproduit les deux résultats de corrélation de rang publiés,
y compris les coefficients sous-jacents en pleine précision :

| Profil           | LIVE Spearman | LIVE Kendall tau-b | IVC Spearman | IVC Kendall tau-b |
| ---------------- | ------------: | -----------------: | -----------: | ----------------: |
| Publié (auteurs) |      0.947904 |           0.796291 |     0.901820 |          0.722305 |
| SSIM.js Gaussian |      0.947904 |           0.796291 |     0.901820 |          0.722305 |
| SSIM.js Weber    |      0.946737 |           0.794720 |     0.848942 |          0.660770 |

[Analyse complète, avec les corrélations des bibliothèques concurrentes](benchmarks/author-opinion.json).

<!-- REFERENCE_OPINION:END -->

Le DMOS de LIVE est inversé pour que les valeurs élevées indiquent une meilleure qualité ; le MOS
d’IVC va déjà dans ce sens. Spearman et Kendall tau-b mesurent l’accord de classement. Il n’y a
ni transformation logistique ajustée, ni nouvelle expérience subjective, ni affirmation
statistique qu’une corrélation proche est meilleure qu’une autre. Une variante peut bien corréler
avec les notes humaines tout en différant de l’algorithme numérique des auteurs.

## Précision et vitesse sont deux affirmations distinctes

La précision est mesurée plus haut sur LIVE et IVC. La vitesse est mesurée sur d’autres paires
d’images, face aux autres bibliothèques SSIM JavaScript : voir
[Vitesse face aux autres bibliothèques SSIM](Comparison.md).

Une affirmation défendable nomme la référence, les entrées, les réglages, la tolérance, les
bibliothèques testées et la charge de travail. Les moments uniformes et quantifiés de Weber sont
une alternative explicite, pas un substitut à la configuration gaussienne de l’article. Voir
[Choisir un algorithme](Algorithms.md).

## Reproduire

```sh
npm ci
npm run build
npm ci --prefix benchmarks/competitors
npm run validate:reference -- --competitors --output /tmp/author-reference.json
npm run validate:conformance -- --output /tmp/analytical.json

python -m venv /tmp/ssim-reference
/tmp/ssim-reference/bin/pip install -r generate/reference-requirements.txt
/tmp/ssim-reference/bin/python scripts/analyze-reference.py --input /tmp/author-reference.json --output /tmp/opinion.json
```

Les tests et la validation lisent le JSON versionné des scores des auteurs sans Python. Le script
optionnel `scripts/export-reference.py --output /tmp/author-scores.json` extrait les valeurs MAT
sans les modifier, vérifie les empreintes des sources et l’ordre du XLS, et n’écrit aucun jeu de
test implicitement. La commande de validation complète impose une erreur maximale de 1e-10 sur les
scores des auteurs. Les rapports refusent un bundle qui change.

La génération des rapports recalcule de façon indépendante les erreurs agrégées, et rejette toute
modification des scripts sources, des verrous de dépendances, des scripts et dépendances de
l’analyse subjective ou des réglages du profil canonique. Les affirmations publiées ne peuvent pas
reposer uniquement sur les champs de synthèse déclarés par un rapport.
