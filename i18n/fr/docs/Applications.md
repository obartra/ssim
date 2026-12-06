<!-- i18n source=f9f8eb0d1b14 -->

# Applications mesurées au-delà d’un score unique de qualité

Cette étude exploratoire, menée en local par le projet SSIM.js, porte sur 704 paires d’images, 16 mesures et une règle d’application à deux seuils, avec trois appels répétés par outil. Elle teste des politiques opérationnelles et des modifications introduites volontairement, pas de nouvelles annotations humaines. L’équation SSIM canonique de la référence des auteurs, le score, les valeurs par défaut et les dépendances côté utilisateur restent inchangés.

Mesuré le 2026-11-29T22:42:53.324Z ; Node v24.22.3, AMD EPYC 9V74 80-Core Processor, Canvas 3.2.3. Les nouveaux comparateurs privés sont ODiff 4.5.0, Resemble.js 5.0.0 et looks-same 10.0.1. La dépendance Canvas optionnelle et obsolète de Resemble est remplacée par la version 3.2.3, prise en charge ; ce remplacement fait partie du verrou enregistré.

## Ce que les mesures établissent

- **Diagnostic régional des captures d’écran :** avec la politique de captures sans perte, la moyenne par défaut détecte 40/112 modifications introduites ; le SSIM régional sur 16×16 en détecte 96/112. Leurs fausses alertes en évaluation sont respectivement de 0/32 et 0/32. Ces résultats valent pour des interfaces générées, pas pour la détection de défauts dans un vrai navigateur.
- **Un contrôle de couleur séparé :** le SSIM régional associé à l’erreur RGB régionale détecte 112/112 modifications avec 0/32 fausse alerte. Les changements à luminance arrondie égale montrent pourquoi le SSIM sur la luminance seule ne peut pas garantir la fidélité des couleurs.
- **Vérification de doublons alignés en vignette :** l’AUROC d’évaluation de la configuration par défaut est de 1.000. À son seuil calibré indépendamment, elle rejette 24/24 paires d’images sans rapport et ne rejette à tort aucune des 72 transformations d’une même source (0/72). Il ne s’agit pas d’une recherche de doublons insensible au recadrage, sémantique ou sur un grand index.
- **Choix de la compression :** on peut minimiser la taille réelle en octets d’un JPEG sous une cible SSIM choisie par l’appelant. Les gains mesurés plus bas établissent un compromis d’ingénierie, pas une acceptabilité humaine ni une supériorité sur une autre métrique perceptive.

Les outils dédiés à la comparaison de pixels et le contrôle RGB régional détectent eux aussi les 112 défauts de la politique stricte sans fausse alerte en évaluation. Dans cette étude pilote, la règle hybride n’apporte aucun gain de détection par rapport au seul contrôle RGB régional. Ces résultats justifient des diagnostics utiles, pas une affirmation de supériorité du SSIM.

![Sondes vérifiées sur la source : icône manquante, couleur à luminance égale et petite marque](assets/application-probes.png)

## Politique de captures, regroupement et calibration

Trente-deux captures sources, générées indépendamment, contiennent du texte, des panneaux, des boutons colorés et des icônes, en 320×240 ou 768×512. Les dix variantes d’une même source restent ensemble : 16 sources calibrent les seuils et 16 autres sources servent à l’évaluation. Elles partagent une même famille de rendu synthétique et une pile de polices fixe ; aucune annotation issue de vrais sites ou de plusieurs navigateurs n’est sous-entendue.

Pour chaque métrique continue, le seuil est le plus grand score de dégradation parmi les variantes de calibration acceptées ; seuls les scores strictement supérieurs sont signalés. Cela garantit zéro fausse alerte en calibration, pas zéro fausse alerte en évaluation. Aucune annotation d’évaluation ne sert à régler les seuils. L’adaptateur de looks-same ne renvoie qu’un résultat d’égalité ; sa décision booléenne existante est donc évaluée telle quelle, au lieu d’appliquer à un booléen un seuil appris qui n’aurait pas de sens. Ses erreurs de calibration restent dans les résultats bruts. La règle hybride applique un OU à deux seuils calibrés séparément, SSIM régional et RGB régional ; ce n’est pas un nouveau score SSIM.

### Politique de captures sans perte

Accepter les copies exactes et un bruit d’arrondi déterministe de ±1 par canal. Rejeter les sept classes de défauts introduits. Le JPEG est exclu de cette politique. L’évaluation compte 112 paires défectueuses et 32 paires acceptées.

| Méthode                               | AUROC d’évaluation | Modifications détectées / introduites | Fausses alertes / paires acceptées |
| ------------------------------------- | -----------------: | ------------------------------------: | ---------------------------------: |
| **SSIM.js Gaussian par défaut**       |              0.714 |                        40/112 (35.7%) |                        0/32 (0.0%) |
| SSIM.js, moyenne en pleine résolution |              0.643 |                        40/112 (35.7%) |                        1/32 (3.1%) |
| SSIM régional, 16×16                  |              0.893 |                        96/112 (85.7%) |                        0/32 (0.0%) |
| SSIM régional, 32×32                  |              0.893 |                        96/112 (85.7%) |                        0/32 (0.0%) |
| Pire fenêtre SSIM unique              |              0.893 |                        96/112 (85.7%) |                        1/32 (3.1%) |
| SSIM.js Weber                         |              0.732 |                        56/112 (50.0%) |                        0/32 (0.0%) |
| BlazeDiff JS Gaussian                 |              0.786 |                        56/112 (50.0%) |                        0/32 (0.0%) |
| BlazeDiff Rust Gaussian               |              0.786 |                        56/112 (50.0%) |                        0/32 (0.0%) |
| pixelmatch                            |              1.000 |                      112/112 (100.0%) |                        0/32 (0.0%) |
| RMSE RGB global                       |              0.964 |                       104/112 (92.9%) |                        0/32 (0.0%) |
| RMSE RGB régional                     |              1.000 |                      112/112 (100.0%) |                        0/32 (0.0%) |
| Resemble.js                           |              1.000 |                      112/112 (100.0%) |                        0/32 (0.0%) |
| looks-same (décision par défaut fixe) |              1.000 |                      112/112 (100.0%) |                        0/32 (0.0%) |
| ODiff                                 |              1.000 |                      112/112 (100.0%) |                        0/32 (0.0%) |
| **SSIM régional + contrôle RGB**      |    — (deux seuils) |                      112/112 (100.0%) |                        0/32 (0.0%) |

Les comptes par classe ci-dessous indiquent **signalées / total**. Signaler une modification introduite est une détection ; signaler une perturbation tolérée est une fausse alerte. Aucune méthode n’est créditée pour la seule raison qu’elle donne une forte similarité sur l’image entière.

| Modification introduite / perturbation tolérée | **SSIM.js Gaussian par défaut** | SSIM régional, 16×16 | RMSE RGB régional | **SSIM régional + contrôle RGB** | pixelmatch | ODiff | looks-same (décision par défaut fixe) |
| ---------------------------------------------- | ------------------------------: | -------------------: | ----------------: | -------------------------------: | ---------: | ----: | ------------------------------------: |
| identical                                      |                            0/16 |                 0/16 |              0/16 |                             0/16 |       0/16 |  0/16 |                                  0/16 |
| rounding-noise                                 |                            0/16 |                 0/16 |              0/16 |                             0/16 |       0/16 |  0/16 |                                  0/16 |
| missing-icon                                   |                            0/16 |                16/16 |             16/16 |                            16/16 |      16/16 | 16/16 |                                 16/16 |
| missing-text                                   |                            8/16 |                16/16 |             16/16 |                            16/16 |      16/16 | 16/16 |                                 16/16 |
| moved-button                                   |                            8/16 |                16/16 |             16/16 |                            16/16 |      16/16 | 16/16 |                                 16/16 |
| color-only                                     |                            0/16 |                 0/16 |             16/16 |                            16/16 |      16/16 | 16/16 |                                 16/16 |
| border-line                                    |                            8/16 |                16/16 |             16/16 |                            16/16 |      16/16 | 16/16 |                                 16/16 |
| tiny-mark                                      |                            0/16 |                16/16 |             16/16 |                            16/16 |      16/16 | 16/16 |                                 16/16 |
| blur                                           |                           16/16 |                16/16 |             16/16 |                            16/16 |      16/16 | 16/16 |                                 16/16 |

### Politique de captures plus tolérante

Accepter aussi le JPEG en qualité .99 comme perturbation tolérée, en calibration comme en évaluation. On demande ainsi délibérément au détecteur de tolérer les artefacts de codec tout en repérant de petites modifications ; certaines applications refuseraient cette politique. L’évaluation compte 112 paires défectueuses et 48 paires acceptées. La configuration par défaut détecte 40/112 modifications et la règle régionale 16×16 en détecte 96/112. Un changement de politique peut inverser ou affaiblir un avantage apparent.

| Méthode                               | AUROC d’évaluation | Modifications détectées / introduites | Fausses alertes / paires acceptées |
| ------------------------------------- | -----------------: | ------------------------------------: | ---------------------------------: |
| **SSIM.js Gaussian par défaut**       |              0.762 |                        40/112 (35.7%) |                        0/48 (0.0%) |
| SSIM.js, moyenne en pleine résolution |              0.714 |                        40/112 (35.7%) |                        1/48 (2.1%) |
| SSIM régional, 16×16                  |              0.881 |                        96/112 (85.7%) |                        0/48 (0.0%) |
| SSIM régional, 32×32                  |              0.881 |                        96/112 (85.7%) |                        0/48 (0.0%) |
| Pire fenêtre SSIM unique              |              0.881 |                        96/112 (85.7%) |                        1/48 (2.1%) |
| SSIM.js Weber                         |              0.774 |                        56/112 (50.0%) |                        0/48 (0.0%) |
| BlazeDiff JS Gaussian                 |              0.833 |                        56/112 (50.0%) |                        0/48 (0.0%) |
| BlazeDiff Rust Gaussian               |              0.833 |                        56/112 (50.0%) |                        0/48 (0.0%) |
| pixelmatch                            |              0.988 |                       104/112 (92.9%) |                        0/48 (0.0%) |
| RMSE RGB global                       |              0.952 |                       104/112 (92.9%) |                        0/48 (0.0%) |
| RMSE RGB régional                     |              1.000 |                      112/112 (100.0%) |                        0/48 (0.0%) |
| Resemble.js                           |              1.000 |                      112/112 (100.0%) |                        0/48 (0.0%) |
| looks-same (décision par défaut fixe) |              0.833 |                      112/112 (100.0%) |                      16/48 (33.3%) |
| ODiff                                 |              0.984 |                       104/112 (92.9%) |                        0/48 (0.0%) |
| **SSIM régional + contrôle RGB**      |    — (deux seuils) |                      112/112 (100.0%) |                        0/48 (0.0%) |

## Vérification de quasi-doublons alignés

On prend les 24 premières photographies de référence LIVE existantes, dans l’ordre de tri, redimensionnées en 320×240. Douze sources calibrent et douze autres sources servent à l’évaluation. Les variantes d’une même source sont des copies, des JPEG .85/.55, un flou 3×3, une translation d’un pixel et un aller-retour de redimensionnement à 75%. Les négatifs associent deux autres photographies de la même partition. Les deux images d’un négatif restent hors de la partition opposée. La provenance de la source définit la tâche ; ces négatifs sont volontairement limités, ce ne sont pas des sosies difficiles tirés d’une collection en production. Une dégradation plus élevée signifie « source différente ».

| Méthode                               | AUROC d’évaluation | Modifications détectées / introduites | Fausses alertes / paires acceptées |
| ------------------------------------- | -----------------: | ------------------------------------: | ---------------------------------: |
| **SSIM.js Gaussian par défaut**       |              1.000 |                        24/24 (100.0%) |                        0/72 (0.0%) |
| SSIM.js, moyenne en pleine résolution |              1.000 |                        24/24 (100.0%) |                        0/72 (0.0%) |
| SSIM régional, 16×16                  |              0.972 |                          3/24 (12.5%) |                        2/72 (2.8%) |
| SSIM régional, 32×32                  |              0.985 |                         22/24 (91.7%) |                        1/72 (1.4%) |
| Pire fenêtre SSIM unique              |              0.979 |                           0/24 (0.0%) |                        1/72 (1.4%) |
| SSIM.js Weber                         |              1.000 |                        24/24 (100.0%) |                        0/72 (0.0%) |
| BlazeDiff JS Gaussian                 |              1.000 |                        24/24 (100.0%) |                        0/72 (0.0%) |
| BlazeDiff Rust Gaussian               |              1.000 |                        24/24 (100.0%) |                        0/72 (0.0%) |
| pixelmatch                            |              1.000 |                        24/24 (100.0%) |                        0/72 (0.0%) |
| RMSE RGB global                       |              1.000 |                        24/24 (100.0%) |                        0/72 (0.0%) |
| RMSE RGB régional                     |              1.000 |                        24/24 (100.0%) |                        0/72 (0.0%) |
| Resemble.js                           |              1.000 |                        24/24 (100.0%) |                        0/72 (0.0%) |
| looks-same (décision par défaut fixe) |              0.583 |                        24/24 (100.0%) |                      60/72 (83.3%) |
| ODiff                                 |              1.000 |                        24/24 (100.0%) |                        0/72 (0.0%) |
| **SSIM régional + contrôle RGB**      |    — (deux seuils) |                        24/24 (100.0%) |                        2/72 (2.8%) |

La plupart des métriques continues, y compris la simple erreur RGB, séparent elles aussi parfaitement ces négatifs faciles entre photos sans rapport. Cette étude pilote établit la faisabilité, mais aucun avantage propre au SSIM. Elle justifie d’évaluer le SSIM comme vérification finale après une étape de recherche peu coûteuse par hachage ou par embedding. Elle ne mesure ni la recherche, ni le coût de l’index de candidats, ni les contenus pivotés ou recadrés, ni les prises de vue indépendantes, ni l’équivalence sémantique. Le comportement face à un décalage d’un pixel et au rééchantillonnage reste propre à chaque tâche.

## Taille JPEG et qualité structurelle

Chacune des 24 vignettes est encodée à huit réglages de qualité fixes, décodée, puis comparée à l’originale avec le SSIM par défaut de la référence des auteurs. Pour chaque cible, on retient le plus petit fichier réellement encodé parmi les candidats qui l’atteignent. La taille de base provient du même encodeur en qualité .99 ; le décodage et l’encodage ne comptent pas comme exécution du SSIM. Chaque candidat est examiné, sans supposer que les scores croissent avec la qualité de l’encodeur.

| Cible SSIM canonique | Photos avec un réglage qui passe | Gain médian en octets par rapport au JPEG .99 | Qualité JPEG médiane retenue |
| -------------------- | -------------------------------: | --------------------------------------------: | ---------------------------: |
| 0.95                 |                            24/24 |                                         70.5% |                          0.8 |
| 0.99                 |                            24/24 |                                         38.2% |                         0.95 |

La cible est une contrainte numérique choisie par l’appelant, pas un verdict humain de réussite ou d’échec. Les résultats dépendent du contenu, de l’encodeur, du sous-échantillonnage de la chrominance et de la taille de l’image ; ils n’établissent pas qu’un SSIM de .99 signifie « visuellement sans perte » et ne protègent pas contre les changements de couleur seuls. Les contrôles de qualité d’images vidéo peuvent reprendre ce schéma pour des images alignées, mais le scintillement temporel et les codecs vidéo n’ont pas été testés.

## Utiliser le SSIM régional sans modifier la métrique de référence

Appelez `ssim(a,b,{downsample:false,map:true})`. Gardez `.mssim` comme SSIM moyen canonique. Examinez séparément une moyenne carrée glissante sur `.ssim_map` ; l’[implémentation en O(largeur × hauteur)](../benchmarks/applications/regions.mjs) de l’étude trouve la pire région de 16×16 ou 32×32. Son résultat est une agrégation de diagnostic, avec une autre agrégation. Ce n’est pas le SSIM moyen publié par les auteurs.

Pour la configuration 11×11 en pleine résolution utilisée ici, une région de la carte qui commence en `(left,top)` et mesure `w×h` couvre les pixels d’entrée `(left,top,w+10,h+10)`. C’est l’union de ces fenêtres locales, pas une segmentation exacte du défaut. La région peut inclure des pixels inchangés. Les cartes sous-échantillonnées demandent en plus une correspondance d’échelle et d’origine ; cette étude évite cette ambiguïté en désactivant la mise à l’échelle pour les diagnostics régionaux.

Le traitement par pire région évite de diluer un petit défaut sur toute l’image. Il rend aussi la taille de région et la sensibilité aux perturbations déterminantes. Le contrôle RGB complète le SSIM sur la luminance et reste une règle d’application distincte. Ces sondes ignorent le canal alpha ; les entrées transparentes demandent une politique de composition définie. L’alignement arbitraire, l’exclusion des zones dynamiques et la gestion des couleurs ne sont pas des propriétés automatiques du SSIM.

## Pistes pour les métriques de qualité

L’[étude distincte sur la qualité multi-échelle fixe et sensible à la couleur](Quality-directions.md) recalcule les prédictions sur les 964 images dégradées existantes notées par des humains. Elle teste explicitement d’autres algorithmes et laisse intact le contrat SSIM canonique de cette bibliothèque.

## Intégrité des mesures et limites

Tous les outils reçoivent les mêmes pixels RGBA opaques ; les API qui attendent une image encodée reçoivent un encodage PNG de ces pixels. Les entrées et les tampons encodés sont hachés. Chaque résultat doit être fini et identique sur trois appels répétés ; les entrées sont hachées avant et après. Les scripts sources, le protocole, les verrous, le bundle courant et les binaires natifs reçoivent une empreinte avant et après l’étude, revérifiée par le générateur de ce rapport. Le rapport reconstruit de façon indépendante les seuils, les matrices de confusion et les AUROC à partir des scores bruts des paires, et vérifie les agrégats enregistrés. Sept tests de recherche contrôlent les ex aequo de rang, les fenêtres glissantes par rapport à une énumération exhaustive des rectangles, les scores négatifs, l’insensibilité à la couleur, la gestion des égalités et la séparation de la calibration.

Les chronomètres couvrent des périmètres distincts. Le cœur de SSIM.js, pixelmatch et les autres API RGBA reçoivent des pixels décodés. Resemble et looks-same décodent des PNG ; ODiff effectue en plus une communication inter-processus locale et écrit un PNG de différence temporaire, car son API serveur exige une sortie. L’encodage PNG est hors de tous les chronomètres de comparaison. Trois répétitions entrelacées donnent des temps de diagnostic, pas des mesures de débit à chaud en processus indépendants ni un classement équitable des performances entre ces périmètres. Pour ces affirmations, utilisez [le banc d’essai contrôlé des bibliothèques](Comparison.md) et [les mesures Rust sur des paires qui changent](Rust-changing-images.md).

L’étude est exploratoire et de petite taille. Les annotations de défauts synthétiques ne mesurent ni la visibilité pour un humain, ni la gravité, ni l’accessibilité, ni l’importance fonctionnelle. Les seuils ne sont pas des valeurs par défaut universelles. Ces gabarits ne constituent pas un banc d’essai vierge tiré d’applications réelles. Les résultats existants sur les notes humaines LIVE/IVC restent des [éléments de preuve](Reference-fidelity.md) distincts, tout comme l’[exploration de la qualité apprise](../benchmarks/applications/README.md#next-evidence).

## Reproduire

```sh
npm ci
npm run build
npm ci --prefix benchmarks/competitors
npm ci --prefix benchmarks/applications
node --test --experimental-test-isolation=none spec/research/applications.spec.mjs
node benchmarks/applications/study.mjs
node scripts/report-applications.mjs
node scripts/illustrate-applications.mjs
```

ODiff a besoin du binaire local de sa plateforme prise en charge. Les chemins de l’instantané figé ciblent pour l’instant Linux x64 ; les autres plateformes doivent enregistrer leurs propres chemins de liaison, au lieu de faire comme si des résultats natifs existaient. `--quick` est un test de fumée et ne peut pas générer ce rapport. [Les paires brutes, seuils, échecs et temps](../benchmarks/applications/results/study.json), [la politique figée](../benchmarks/applications/protocol.json) et [la construction des jeux de test](../benchmarks/applications/fixtures.mjs) sont versionnés. Rien de cette étude privée n’est livré avec la bibliothèque destinée aux utilisateurs.
