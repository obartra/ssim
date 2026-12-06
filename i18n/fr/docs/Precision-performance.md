<!-- i18n source=1d50923b9340 -->

# Étude de précision et de performance

Enregistrée le 2026-11-29T21:27:51.870Z. Cette étude de recherche est figée. Elle porte sur la référence à carte complète du commit `804eb56` (bundle `ed1d0fa3`). L’étude complète est conservée sur la branche locale `research/precision-study`. Une modification ultérieure rend les cartes publiques facultatives ; ces mesures de temps restent limitées à la référence à carte complète enregistrée.

Sur cette machine, la configuration exacte la plus rapide mesurée avec une carte de nombres ordinaires est **wasm-indexed64** (1.00–2.28× sur les sept jeux de test). Ce classement utilise la moyenne géométrique des accélérations par jeu de test. Ce n’est pas une garantie de performance universelle. Les cartes typées possédées, la sortie limitée au score et les références fixes sont des contrats distincts, présentés plus bas. Toutes les variantes exactes conservent la précision actuelle par rapport aux valeurs publiées par les auteurs : aucune approximation n’est nécessaire pour obtenir les gains démontrés à résultat exact.

## Ce qui a été testé

25 configurations sur sept jeux de test de comparaison existants, avec 3 processus Node isolés par configuration et un ordre des processus tournant. Chaque processus effectue huit itérations de chauffe et douze échantillons groupés par jeu de test ; les médianes combinent les 36 échantillons. Les empreintes des entrées, les échantillons bruts, les temps d’initialisation et de premier appel et les empreintes des sources sont conservés dans les [données de temps](../benchmarks/precision/results/timing.json). Les mesures incluent la vérification des entrées et des options du profil fixe, la préparation, le filtrage, l’agrégation et la sortie possédée. Elles excluent les imports, le décodage des entrées et la lecture des fichiers. Les lignes à référence en cache et à entrées résidentes font moins de travail par appel, par choix explicite d’API ; elles ne remplacent pas directement une comparaison ponctuelle.

La précision utilise les 1167 enregistrements LIVE/IVC publiés par les auteurs, plus 20 paires synthétiques (plates, presque plates, impulsionnelles et à contraste inversé) et 7 paires du banc d’essai, dont une mise à l’échelle d’un facteur 3. Elle vérifie les cartes complètes et l’absence de modification des entrées. La valeur par défaut JavaScript actuelle, figée, sert d’oracle pour les cartes ; les valeurs publiées indépendantes servent d’oracle pour le score moyen. Les 16,777,216 combinaisons RGB d’octets ont aussi été vérifiées à part, pour l’accord exact de la LUT et de l’arrondi. Consultez les [données de précision](../benchmarks/precision/results/accuracy.json) et les options de compilation enregistrées.

Ce sont des prototypes à paramètres fixes : Gaussian de 11 pixels, sigma 1.5, constantes par défaut, niveaux de gris MATLAB et mise à l’échelle de Wang. Ils n’implémentent pas l’intégralité du contrat public d’options et d’erreurs. Toute intégration publique demande une gestion de repli pour les options personnalisées et d’autres vérifications de compatibilité.

## Effet et précision

Une vitesse supérieure à 1× est plus rapide. Les bornes ci-dessous sont des maxima observés sur les données évaluées, pas des garanties d’erreur universelles.

| Expérience            | Vitesse à chaud par rapport à la référence à carte complète | Plus grand écart moyen | Plus grand écart de carte locale | Sortie / charge de travail               |
| --------------------- | ----------------------------------------------------------: | ---------------------: | -------------------------------: | ---------------------------------------- |
| baseline              |                                                  1.00–1.00× |                      0 |                                0 | nouvelle carte numérique                 |
| fused-prepare         |                                                  0.79–1.03× |                      0 |                                0 | nouvelle carte numérique                 |
| unrolled11            |                                                  0.88–1.10× |                      0 |                                0 | nouvelle carte numérique                 |
| combined              |                                                  0.83–1.15× |                      0 |                                0 | nouvelle carte numérique                 |
| workspace             |                                                  0.85–1.17× |                      0 |                                0 | nouvelle carte numérique                 |
| score-only            |                                                  0.88–1.15× |                      0 |                                — | score seul                               |
| typed-map             |                                                  0.89–1.18× |                      0 |                                0 | nouvelle carte Float64                   |
| mixed-rows            |                                                  0.88–1.10× |                1.02e-5 |                          9.43e-5 | nouvelle carte numérique                 |
| mixed-inputs          |                                                  0.88–1.16× |               4.30e-10 |                          1.06e-7 | nouvelle carte numérique                 |
| mixed-both            |                                                  0.88–1.14× |                1.02e-5 |                          9.43e-5 | nouvelle carte numérique                 |
| truncated9            |                                                  0.92–1.39× |                2.47e-2 |                          3.54e-1 | nouvelle carte numérique                 |
| cached-reference      |                                                  1.51–2.15× |                      0 |                                0 | référence fixe, nouvelle carte           |
| cached-score          |                                                  1.58–2.37× |                      0 |                                — | référence fixe, score seul               |
| wasm-scalar64         |                                                  0.85–1.24× |                      0 |                                0 | nouvelle carte numérique                 |
| wasm-simd64           |                                                  0.90–1.52× |                      0 |                                0 | nouvelle carte numérique                 |
| wasm-indexed64        |                                                  1.00–2.28× |                      0 |                                0 | nouvelle carte numérique                 |
| wasm-score64          |                                                  1.06–2.58× |                      0 |                                — | score seul                               |
| wasm-typed64          |                                                  1.03–2.37× |                      0 |                                0 | nouvelle carte Float64                   |
| wasm-resident64       |                                                  0.97–1.55× |                      0 |                                0 | entrées WASM résidentes, nouvelle carte  |
| wasm-simd32           |                                                  0.92–1.68× |                1.97e-5 |                          5.43e-4 | nouvelle carte numérique                 |
| wasm-score32          |                                                  1.10–3.51× |                1.97e-5 |                                — | score seul                               |
| wasm-cached64         |                                                  1.67–2.28× |                      0 |                                0 | référence fixe, nouvelle carte numérique |
| wasm-cached-indexed64 |                                                  1.95–3.59× |                      0 |                                0 | référence fixe, nouvelle carte numérique |
| wasm-cached-typed64   |                                                  1.99–3.58× |                      0 |                                0 | référence fixe, nouvelle carte Float64   |
| wasm-cached-score64   |                                                  1.99–4.11× |                      0 |                                — | référence fixe, score seul               |

Toutes les configurations exactes (baseline, fused-prepare, unrolled11, combined, workspace, score-only, typed-map, cached-reference, cached-score, wasm-scalar64, wasm-simd64, wasm-indexed64, wasm-score64, wasm-typed64, wasm-resident64, wasm-cached64, wasm-cached-indexed64, wasm-cached-typed64, wasm-cached-score64) donnent des scores moyens identiques au bit près, ainsi que toutes les valeurs de carte disponibles, sur les paires évaluées. Leur erreur maximale par rapport aux valeurs publiées par les auteurs est de 8.17e-14, héritée de l’implémentation actuelle. Les lignes à score seul ne peuvent pas établir l’égalité des cartes, puisqu’elles ne renvoient pas de carte.

Les données séparent plusieurs choix numériques. mixed-inputs stocke en Float32 les échantillons fractionnaires sous-échantillonnés ; mixed-rows arrondit les lignes horizontales de moments ; mixed-both fait les deux. SIMD32 utilise des échantillons préparés, des poids, des moments et une arithmétique locale en Float32, avec une accumulation de la moyenne en Float64. Truncated9 renormalise neuf coefficients en gardant les centres des fenêtres de 11 et la géométrie de sortie d’origine. Ses écarts reflètent donc un changement de support, pas des positions de sortie supplémentaires.

## Temps absolus à chaud

| Expérience            | bruit 256×256 | interface 1024×768 | interface 1080p |
| --------------------- | ------------: | -----------------: | --------------: |
| baseline              |       4.57 ms |           12.33 ms |        25.61 ms |
| fused-prepare         |       4.44 ms |           14.10 ms |        29.16 ms |
| unrolled11            |       4.57 ms |           13.03 ms |        25.77 ms |
| combined              |       4.43 ms |           14.81 ms |        28.87 ms |
| workspace             |       4.28 ms |           13.80 ms |        30.11 ms |
| score-only            |       4.31 ms |           13.92 ms |        29.19 ms |
| typed-map             |       4.28 ms |           13.58 ms |        28.68 ms |
| mixed-rows            |       4.28 ms |           13.98 ms |        29.02 ms |
| mixed-inputs          |       4.46 ms |           13.98 ms |        29.16 ms |
| mixed-both            |       4.30 ms |           13.99 ms |        28.68 ms |
| truncated9            |       3.30 ms |           12.57 ms |        27.97 ms |
| cached-reference      |       2.42 ms |            7.35 ms |        14.95 ms |
| cached-score          |       2.12 ms |            6.95 ms |        13.96 ms |
| wasm-scalar64         |       4.46 ms |           13.22 ms |        30.10 ms |
| wasm-simd64           |       3.47 ms |           11.96 ms |        28.31 ms |
| wasm-indexed64        |       2.13 ms |           10.03 ms |        25.61 ms |
| wasm-score64          |       1.77 ms |            9.76 ms |        24.23 ms |
| wasm-typed64          |       1.92 ms |            9.62 ms |        24.75 ms |
| wasm-resident64       |       3.52 ms |           11.69 ms |        26.53 ms |
| wasm-simd32           |       3.00 ms |           11.49 ms |        27.81 ms |
| wasm-score32          |       1.30 ms |            8.83 ms |        23.19 ms |
| wasm-cached64         |       2.71 ms |            7.09 ms |        15.36 ms |
| wasm-cached-indexed64 |       1.40 ms |            5.52 ms |        13.14 ms |
| wasm-cached-typed64   |       1.28 ms |            5.17 ms |        12.84 ms |
| wasm-cached-score64   |       1.11 ms |            5.08 ms |        12.89 ms |

![Variantes à résultat exact mesurées, avec des contrats de propriété et de réutilisation différents](assets/precision-speed.svg)

La référence est mesurée à nouveau dans cette expérience : ne divisez pas des temps issus d’études antérieures pour annoncer une accélération avant/après. La charge de la machine partagée, le ramasse-miettes et le comportement du JIT influent sur les résultats.

## Comment les modifications se combinent

```mermaid
flowchart TD
  A[Author-reference Gaussian] --> B[Fused preparation and reusable workspace]
  B --> C[Float64 SIMD]
  C --> D[Indexed number-array map]
  C --> E[Owned Float64 map]
  C --> F[Score only]
  C --> G[Cache reference pixels and two moments]
  G --> H[Indexed number-array map]
  G --> I[Owned Float64 map]
  G --> J[Score only]
```

- **combined** = préparation MATLAB/box fusionnée + filtrage à 11 coefficients déroulé statiquement + accumulation de la moyenne pendant la création de la carte.
- **workspace** ajoute des tampons réutilisables pour l’image préparée et les moments, tout en renvoyant un nouveau tableau de nombres. **typed-map** ajoute un nouveau Float64Array possédé ; **score-only** ne renvoie pas de carte. La réutilisation des tampons n’autorise jamais l’écrasement d’un résultat déjà renvoyé.
- **cached-reference** stocke en plus les échantillons de référence préparés, immuables, et leurs deux moments filtrés. Chaque comparaison prépare quand même la nouvelle image et recalcule ses trois moments variables. **cached-score** combine cela avec une sortie limitée au score. L’initialisation de la référence et le stockage du cache sont mesurés à part.
- **wasm-simd64** combine une instance persistante, une mémoire linéaire réutilisable, une préparation fusionnée et du SIMD Float64 explicite sur deux voies. Les deux copies RGBA et la conversion en tableau de nombres JavaScript possédé sont chronométrées. **wasm-typed64** copie plutôt vers un Float64Array possédé ; **wasm-score64** renvoie seulement le scalaire.
- **wasm-indexed64** garde la sortie en tableau de nombres ordinaire, mais lit le résultat par index au lieu d’une conversion Array.from fondée sur un itérateur. **wasm-cached-indexed64** ajoute le cache de la référence. Cette modification de l’adaptateur conserve le calcul mathématique et le type de sortie.
- **wasm-cached64**, **wasm-cached-typed64** et **wasm-cached-score64** ajoutent le cache de la référence préparée et de ses deux moments à l’implémentation SIMD Float64 réelle. Leurs gains combinés sont mesurés directement ; ne multipliez pas les facteurs d’accélération individuels.
- **wasm-resident64** supprime les copies RGBA répétées pour des tampons d’entrée déjà résidents et inchangés. C’est un diagnostic pour un autre contrat d’entrée, pas l’API ordinaire qui reçoit les tampons de l’appelant.

La version JS avec cache utilise environ un plan de référence préparé en Float64 et deux plans filtrés en Float64, en plus de l’espace de travail temporaire. La mémoire WASM contient les copies des entrées, les échantillons préparés, l’espace de travail, les caches facultatifs et la sortie. Elle grandit par pages et reste à son niveau maximal. Ce choix échange la pression d’allocation et de ramasse-miettes contre de la mémoire conservée. La concurrence asynchrone et les références qui changent demandent des contextes indépendants ou une invalidation explicite.

## Quand seul le score final compte

L’orientation privilégiée par l’utilisateur est de donner la priorité au score moyen et de rendre facultative la sortie annexe. Les chemins exacts à score seul évaluent toutes les mêmes fenêtres locales et agrègent dans le même ordre ; ils n’échantillonnent pas moins de fenêtres et n’approximent pas SSIM. Sans carte, il n’y a pas de sortie à allouer, écrire ou copier. Le prototype a quand même besoin de tampons de travail pour les moments afin de calculer le score.

| Configuration à score seul | bruit 256×256 | interface 1080p | Plus grand écart moyen |
| -------------------------- | ------------: | --------------: | ---------------------: |
| score-only                 |       4.31 ms |        29.19 ms |                      0 |
| cached-score               |       2.12 ms |        13.96 ms |                      0 |
| wasm-score64               |       1.77 ms |        24.23 ms |                      0 |
| wasm-cached-score64        |       1.11 ms |        12.89 ms |                      0 |
| wasm-score32               |       1.30 ms |        23.19 ms |                1.97e-5 |

Garder l’objet résultat habituel avec `mssim` tout en rendant `ssim_map` facultatif peut préserver le code qui lit le score. Modifier l’enveloppe du résultat scalaire ou retirer un petit champ de temps a peu de chances d’apporter les gains liés à la suppression d’une grande carte. La génération de la carte doit rester disponible pour le diagnostic et la validation interne des cartes complètes. Le prototype JavaScript à score seul combine aussi un autre préparateur et un autre filtre, et régresse sur certains jeux de test ; ses chiffres n’isolent pas le coût de la seule suppression de la carte. Les lignes SIMD appariées, carte complète contre score seul, montrent le compromis réel de l’implémentation combinée. Cette recherche ne modifie aucune API ni valeur par défaut publique.

## Initialisation et taille

| Configuration WASM | Octets bruts | Octets gzip | Médiane d’initialisation du premier jeu de test | Médiane du premier appel |
| ------------------ | -----------: | ----------: | ----------------------------------------------: | -----------------------: |
| wasm-scalar64      |         5113 |        2154 |                                         1.22 ms |                  1.31 ms |
| wasm-simd64        |         5683 |        2672 |                                         1.27 ms |                  1.32 ms |
| wasm-simd32        |         9448 |        4071 |                                         1.64 ms |                  1.60 ms |
| wasm-cached64      |        11788 |        5447 |                                         2.12 ms |                  4.53 ms |

La compilation et l’instanciation WASM et l’initialisation du cache ne font pas partie des temps à chaud ; elles sont enregistrées à part. Le premier appel inclut la croissance initiale de la mémoire et de l’espace de travail. Le téléchargement des fichiers d’entrée et le transfert réseau ne sont pas mesurés. Quelques petites comparaisons ponctuelles peuvent ne pas amortir ces coûts. Le compilateur est Clang 19.1.7, sans fast-math et avec la contraction en virgule flottante désactivée ; la vectorisation scalaire est désactivée pour le témoin scalaire. Les prototypes WASM facultatifs ne figurent pas dans le paquet npm distribué.

## Vérifications et temps dans les navigateurs

| Moteur                | Expérience            | Plage de vitesse par rapport à la référence du moteur | Plus grand écart de carte synthétique |
| --------------------- | --------------------- | ----------------------------------------------------: | ------------------------------------: |
| chromium 159.0.8154.6 | workspace             |                                            0.98–1.01× |                                     0 |
| chromium 159.0.8154.6 | typed-map             |                                            0.92–0.99× |                                     0 |
| chromium 159.0.8154.6 | cached-reference      |                                            1.54–1.73× |                                     0 |
| chromium 159.0.8154.6 | wasm-simd64           |                                            1.46–1.58× |                                     0 |
| chromium 159.0.8154.6 | wasm-indexed64        |                                            1.87–2.30× |                                     0 |
| chromium 159.0.8154.6 | wasm-typed64          |                                            1.97–2.25× |                                     0 |
| chromium 159.0.8154.6 | wasm-score64          |                                            2.05–2.42× |                                     0 |
| chromium 159.0.8154.6 | wasm-cached-typed64   |                                            3.39–3.45× |                                     0 |
| chromium 159.0.8154.6 | wasm-cached-indexed64 |                                            3.50–3.69× |                                     0 |
| chromium 159.0.8154.6 | wasm-cached-score64   |                                            3.75–4.04× |                                     0 |
| firefox 159.0         | workspace             |                                            1.00–1.33× |                                     0 |
| firefox 159.0         | typed-map             |                                            1.14–1.50× |                                     0 |
| firefox 159.0         | cached-reference      |                                            1.60–2.00× |                                     0 |
| firefox 159.0         | wasm-simd64           |                                            1.78–2.00× |                                     0 |
| firefox 159.0         | wasm-indexed64        |                                            1.81–2.48× |                                     0 |
| firefox 159.0         | wasm-typed64          |                                            2.67–3.00× |                                     0 |
| firefox 159.0         | wasm-score64          |                                            2.67–3.43× |                                     0 |
| firefox 159.0         | wasm-cached-typed64   |                                            3.84–4.57× |                                     0 |
| firefox 159.0         | wasm-cached-indexed64 |                                            4.00–4.80× |                                     0 |
| firefox 159.0         | wasm-cached-score64   |                                            4.57–5.65× |                                     0 |
| webkit 27.2           | workspace             |                                            1.50–2.10× |                                     0 |
| webkit 27.2           | typed-map             |                                            1.41–2.10× |                                     0 |
| webkit 27.2           | cached-reference      |                                            2.25–4.00× |                                     0 |
| webkit 27.2           | wasm-simd64           |                                            1.00–1.75× |                                     0 |
| webkit 27.2           | wasm-indexed64        |                                            1.33–2.10× |                                     0 |
| webkit 27.2           | wasm-typed64          |                                            1.20–2.00× |                                     0 |
| webkit 27.2           | wasm-score64          |                                            1.50–2.00× |                                     0 |
| webkit 27.2           | wasm-cached-typed64   |                                            2.00–3.50× |                                     0 |
| webkit 27.2           | wasm-cached-indexed64 |                                            2.00–3.50× |                                     0 |
| webkit 27.2           | wasm-cached-score64   |                                            2.40–3.50× |                                     0 |

Les mesures dans les navigateurs utilisent trois tours à ordre tournant, avec huit itérations de chauffe et douze échantillons groupés par tour (cible de 8 ms, au plus 32 appels par échantillon). Chaque implémentation reçoit une nouvelle page à chaque tour, sur des images synthétiques de taille 64, 256 et 513. Les très petits cas, sensibles à la résolution du minuteur, sont conservés dans les données brutes et exclus du tableau des plages de vitesse. La précision sous Node couvre tout le corpus des auteurs ; les vérifications dans les navigateurs couvrent les jeux de test synthétiques indiqués, pas le corpus complet ni Safari lui-même. Ce sont des tests du noyau de la bibliothèque, pas une revue visuelle de la démonstration.

## Recommandation

Donnez la priorité aux variantes exactes mesurées pour l’API ordinaire. Les contextes réutilisables, le cache d’une référence fixe, les cartes typées et les appels à score seul sont des décisions d’ergonomie et d’API distinctes, avec des coûts de propriété et d’initialisation différents. Le SIMD Float64 peut être évalué comme ressource facultative, avec un repli JavaScript synchrone. Les variantes approchées demandent des tolérances explicites sur l’erreur du score moyen et de la carte, et une revue des seuils au niveau de l’application ; une précision ou une vitesse moyenne ne suffit pas. Gardez la valeur par défaut fidèle aux auteurs à l’abri de tout changement silencieux de support ou de précision.

## Reproduire

Depuis une copie des sources, avec la référence compilée et les dépendances de développement existantes :

```sh
node benchmarks/precision/check.mjs
node benchmarks/precision/accuracy.mjs
node benchmarks/precision/benchmark.mjs
PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS=1 SSIM_WEBKIT_EXECUTABLE=/tmp/ssim-webkit-launch node benchmarks/precision/browser.mjs
node scripts/report-precision.mjs
```

Les variables d’enveloppe WebKit ne servent que sur cette machine ; les environnements ordinaires utilisent les moteurs Playwright installés. Régénérer les noyaux ou recompiler le WASM modifie les empreintes des sources et demande de nouvelles validations et mesures. Utilisez `generate.mjs` et `build-wasm.mjs`, avec `SSIM_CLANG` et `SSIM_WASM_LD` pointant vers une chaîne d’outils Clang/wasm-ld ; aucune installation système ni dépendance de production n’est nécessaire. Tout le travail est local : rien n’a été poussé ni publié.
