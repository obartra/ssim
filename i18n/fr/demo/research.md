<!-- i18n source=54a4358c3bf7 SPEED_SUMMARY=bdf437779ea5 -->

# Proche de l’article.<br>Vérifié sur les données.

SSIM.js reproduit les résultats du SSIM gaussien des auteurs originaux. C’est une affirmation numérique vérifiable, et cette page la vérifie. La concordance entre SSIM et le jugement humain est une autre question, examinée ici sur les jeux de données publiés.

<div class="metric-grid">
<div><strong>1,167</strong><span>scores publiés reproduits</span></div>
<div><strong>8.17 × 10<sup>−14</sup></strong><span>erreur absolue maximale sur le score</span></div>
<div><strong>964</strong><span>images dégradées évaluées par des personnes</span></div>
</div>

## Donne-t-il la même réponse ?

La comparaison utilise les scores LIVE et IVC publiés par les auteurs, et non des valeurs produites par SSIM.js. Les 1,167 comparaisons réussissent toutes, avec une erreur absolue moyenne de **6.08 × 10<sup>−15</sup>**. C’est une concordance à la précision du calcul flottant près, pas une promesse d’identité bit à bit.

![Scores publiés par les auteurs en fonction des scores de SSIM.js ; les points suivent la droite identité](research-plots/fidelity.svg)

<details>
<summary>Qu’a-t-il fallu reproduire ?</summary>

Le réglage par défaut utilise des fenêtres gaussiennes 11×11 (sigma 1.5), les moments de population, les constantes des auteurs, la moyenne sur les fenêtres valides, l’arrondi de luminance compatible MATLAB et la sélection automatique d’échelle.

Reproduire la seule formule de SSIM ne suffit pas. L’alignement du noyau pour les tailles de fenêtre paires et l’arrondi en niveaux de gris doivent aussi suivre le code des auteurs, sinon les scores s’éloignent des scores publiés. Le filtrage séparable conserve tous les coefficients gaussiens tout en réduisant le calcul ; des tests indépendants sur les moments centrés vérifient les scores locaux.

[Lire l’étude complète de fidélité](docs/Reference-fidelity.md).

</details>

## Concorde-t-il avec ce que voient les gens ?

Sur ces deux jeux de données, SSIM.js reproduit les corrélations de rang des auteurs avec les évaluations humaines de la qualité. Une corrélation plus élevée signifie un meilleur accord dans le classement de la qualité des images ; ce n’est pas un pourcentage de prédictions correctes.

| Jeu de données | Images dégradées | Spearman des auteurs | Spearman de SSIM.js | Kendall tau-b, auteurs / SSIM.js |
| -------------- | ---------------: | -------------------: | ------------------: | -------------------------------: |
| LIVE           |              779 |             0.947904 |            0.947904 |                         0.796291 |
| IVC            |              185 |             0.901820 |            0.901820 |                         0.722305 |

![SSIM en fonction des évaluations humaines de la qualité pour LIVE et IVC ; chaque point représente une image dégradée](research-plots/opinion.svg)

Les scores d’opinion différentiels de LIVE sont inversés pour qu’une valeur plus élevée signifie une meilleure qualité ; les scores d’opinion moyens d’IVC vont déjà dans ce sens. L’analyse de corrélation exclut les 203 enregistrements d’images originales de LIVE.

<details>
<summary>Ce que ces résultats établissent, et ce qu’ils n’établissent pas</summary>

Ce sont des résultats descriptifs sur des données existantes, pas une nouvelle expérience subjective ni l’affirmation que SSIM prédit la préférence de chaque personne. L’analyse n’applique aucune transformation logistique ajustée et ne revendique aucune significativité pour les petits écarts entre méthodes. Les défauts de captures d’écran, les changements de couleur exacts et les petites retouches demandent leur propre évaluation.

[Analyse de corrélation complète](docs/Reference-fidelity.md#human-rating-correlation-is-a-separate-question) · [Coefficients bruts et protocole](docs/benchmarks/author-opinion.json) · [Études par application](docs/Applications.md)

</details>

## À quoi Weber renonce-t-il ?

Weber est l’algorithme alternatif : des fenêtres uniformes calculées à partir de sommes glissantes. Sur les mêmes 1,167 paires, il prend 35% du temps de Gaussian (médiane de 4.7 ms contre 13.0 ms par appel). Ses scores s’écartent des scores publiés de 0.024 en moyenne et de 0.154 au plus. Son classement de la qualité des images reste à 0.002 de celui de Gaussian sur LIVE et recule sur IVC.

| Jeu de données | Images dégradées | Spearman Gaussian | Spearman Weber | Kendall tau-b Gaussian | Kendall tau-b Weber |
| -------------- | ---------------: | ----------------: | -------------: | ---------------------: | ------------------: |
| LIVE           |              779 |             0.948 |          0.947 |                  0.796 |               0.795 |
| IVC            |              185 |             0.902 |          0.849 |                  0.722 |               0.661 |

Par type de distorsion sur LIVE (Spearman) :

| Distorsion            | Images | Gaussian | Weber |
| --------------------- | -----: | -------: | ----: |
| JPEG 2000             |    169 |    0.961 | 0.960 |
| JPEG                  |    175 |    0.976 | 0.976 |
| Bruit blanc           |    145 |    0.969 | 0.960 |
| Flou gaussien         |    145 |    0.952 | 0.956 |
| Évanouissement rapide |    145 |    0.956 | 0.954 |

Les temps sont des médianes d’appels qui ne renvoient que le score, sur des pixels décodés, mesurées avec Node 22.23 sur un Intel Xeon à 2.30 GHz. Les temps absolus dépendent de la machine et de la taille des images.

[Choisir un algorithme](docs/Algorithms.md) · [Rapport brut](docs/benchmarks/algorithm-choice.json)

## Plus qu’un seul score de référence

| Vérification                               | Ce qu’elle protège                                                                                 |
| ------------------------------------------ | -------------------------------------------------------------------------------------------------- |
| Scores de référence publiés                | Toute la chaîne : décodage, luminance, échelle et SSIM.                                            |
| Calculs indépendants par fenêtre locale    | Poids gaussiens, entrées fractionnaires, fenêtres paires et impaires, chaque position de la carte. |
| Cas limites analytiques                    | Identité, scores négatifs et comportement avec des constantes de stabilité nulles.                 |
| Corpus Weber de 1,201 paires               | Plus de 190 millions de valeurs locales de carte, comparées à des résultats de référence figés.    |
| Vérifications du paquet et des navigateurs | ESM, CommonJS, déclarations, Chromium, Firefox, WebKit et un vrai Safari.                          |

La version publiée passe 89 tests avec une couverture de 100% des lignes, des branches et des fonctions du cœur, en plus du corpus complet et des vérifications de référence. La couverture est une garantie parmi d’autres ; ce n’est pas une preuve d’exactitude.

[Comment SSIM.js est vérifié](docs/Validation.md) · [CI actuelle](https://github.com/obartra/ssim/actions)

## Quelle est sa vitesse ?

Le cœur pèse **3.92 KiB gzip**, sans dépendance à l’exécution. La vitesse dépend de la taille des images, de l’algorithme et de l’appareil.

<!-- SPEED_SUMMARY:START -->

Gaussian est 2.3 à 5.1 fois plus rapide que la bibliothèque JavaScript de SSIM gaussien d’usage courant la plus rapide après lui. Weber est 2.3 à 3.7 fois plus rapide que la bibliothèque la plus rapide après lui, tous types confondus, sur la capture d’écran 1920×1080 et la photo 1024×768 ; sur la vignette 256×256, image-ssim passe devant avec 0.94 ms contre 1.03 ms. Weber est 13 à 30 fois plus rapide que ssim.js 3.5.0 et renvoie les mêmes scores.

<!-- SPEED_SUMMARY:END -->

La [comparaison de vitesse](./#speed-section) représente chaque bibliothèque sur trois paires d’images et relance la mesure dans votre navigateur. Il s’agit d’appels après échauffement, sur des images décodées, qui renvoient un score. Les bibliothèques préparent les images différemment : un temps plus court ne rend pas deux scores interchangeables.

[Méthode, versions et chiffres bruts](docs/Comparison.md)

## Reproduire les résultats

```sh
npm ci
npm run build
npm run validate:reference -- --output /tmp/author-reference.json
npm run validate:corpus -- --all-live --output /tmp/ssim-corpus.json
```

Les rapports de référence enregistrent les empreintes des entrées, des sources et du build, les options et les scores par image. Une erreur maximale de `1e-10` par rapport aux scores des auteurs est imposée. L’analyse des évaluations humaines utilise les données d’opinion publiées, avec un ordre vérifié et des rangs qui tiennent compte des ex aequo.

[Sources de référence et instructions de reproduction](docs/Reference-fidelity.md#reproduce) · [Rapport brut des scores](docs/benchmarks/author-reference-node24.json) · [Méthodes des bancs d’essai](docs/Comparison.md)

D’après [Wang et al., _Image Quality Assessment: From Error Visibility to Structural Similarity_ (2004)](https://ece.uwaterloo.ca/~z70wang/research/ssim/). Les mentions relatives aux jeux de données, aux algorithmes et aux tiers figurent dans les [licences du dépôt](https://github.com/obartra/ssim/tree/master/LICENSES).
