<!-- i18n source=28757c556848 -->

# Comparaison avec Rust sur des images qui changent

Mesuré le 2026-11-29T22:17:59.913Z sur AMD EPYC 9V74 80-Core Processor, v24.22.3, linux/x64. Ces chiffres sont les mesures du projet lui-même, faites avec l’API de @blazediff/ssim-native@6.2.1 et des implémentations JavaScript et de recherche exactes actuelles de SSIM.js. Ils ne sont pas repris des auteurs des bibliothèques. La liaison native Rust figée est nécessaire ; l’empreinte de son binaire est enregistrée.

## Cas principal : les deux images changent

Chaque appel passe à une autre de huit paires prédécodées, allouées indépendamment. Dans chaque paire, le même décalage de couleur est appliqué aux deux entrées d’origine, ce qui conserve leurs différences d’origine (retouche locale, compression). Le contenu de chaque paire diffère de celui de la suivante. Le lot 1080p occupe environ 126 MiB. C’est un ensemble de travail fini et tournant, pas un flux infini d’images uniques ni une garantie de caches matériels froids.

Les variantes à contexte de référence reconstruisent la préparation de la référence et deux champs de moments gaussiens **pendant l’appel chronométré** chaque fois que la référence change. Aucun score enregistré ni aucune statistique d’une ancienne référence ne peut servir pour la nouvelle paire.

| Charge de travail | JS actuel | JS, contexte de référence | SIMD exact | SIMD exact, contexte de référence | Gaussian (Rust) |
| ----------------- | --------: | ------------------------: | ---------: | --------------------------------: | --------------: |
| tiny-ui           |   0.24 ms |                   0.24 ms |    0.11 ms |                           0.14 ms |         0.05 ms |
| noise-256         |   4.27 ms |                   3.91 ms |    1.87 ms |                           2.46 ms |         0.78 ms |
| photo-jpeg        |  11.86 ms |                  10.90 ms |    5.87 ms |                           6.66 ms |         1.81 ms |
| ui-1024           |  11.76 ms |                  13.41 ms |    9.69 ms |                          10.49 ms |         2.86 ms |
| noise-1024        |  15.53 ms |                  13.36 ms |    9.74 ms |                          10.66 ms |         2.83 ms |
| identical-1024    |  15.12 ms |                  13.60 ms |    9.68 ms |                          10.54 ms |         2.73 ms |
| ui-1080p          |  24.43 ms |                  28.37 ms |   24.09 ms |                          26.77 ms |         8.52 ms |

Le SIMD exact sans cache l’emporte sur 0/7 jeux de test face à Rust (2.07–3.55× la latence de Rust). La version à contexte de référence, avec son coût de reconstruction, l’emporte sur 0/7 (2.67–3.86× la latence de Rust). Un gain obtenu avec une référence en cache sur une autre charge de travail n’est pas une accélération universelle pour de nouvelles paires quelconques.

## Flux distinct : référence stable, image comparée qui change

La référence d’origine reste fixe ; chaque image comparée porte une petite retouche locale différente. Les implémentations avec cache possèdent les échantillons de référence préparés et deux champs filtrés. Elles préparent quand même la nouvelle image comparée et recalculent ses trois champs variables à chaque appel. La construction unique de la référence est exclue des temps à chaud et enregistrée dans les échantillons bruts d’initialisation. L’API publique Rust utilisée ici n’expose pas de contexte de référence préparée équivalent ; son API normale est donc appelée à chaque fois.

| Charge de travail | JS actuel | JS, contexte de référence | SIMD exact | SIMD exact, contexte de référence | Gaussian (Rust) |
| ----------------- | --------: | ------------------------: | ---------: | --------------------------------: | --------------: |
| tiny-ui           |   0.22 ms |                   0.12 ms |    0.10 ms |                           0.07 ms |         0.05 ms |
| noise-256         |   4.16 ms |                   2.69 ms |    1.73 ms |                           1.11 ms |         0.77 ms |
| photo-jpeg        |  11.96 ms |                   6.39 ms |    5.80 ms |                           3.28 ms |         1.82 ms |
| ui-1024           |  11.33 ms |                   7.51 ms |    9.75 ms |                           5.15 ms |         2.67 ms |
| noise-1024        |  14.71 ms |                   6.82 ms |    9.87 ms |                           5.22 ms |         2.72 ms |
| identical-1024    |  13.65 ms |                   6.76 ms |    9.49 ms |                           5.18 ms |         2.79 ms |
| ui-1080p          |  24.56 ms |                  14.21 ms |   24.51 ms |                          12.42 ms |         8.89 ms |

Le SIMD exact avec cache l’emporte sur 0/7 jeux de test face à Rust (1.39–1.93× la latence de Rust). C’est un avantage conditionnel, qui demande une référence stable, et non l’affirmation principale pour l’API par défaut.

## Témoins et interprétation

Le témoin à paire identique fournit plusieurs fois la paire d’origine et les mêmes tampons :

| Charge de travail | JS actuel | JS, contexte de référence | SIMD exact | SIMD exact, contexte de référence | Gaussian (Rust) |
| ----------------- | --------: | ------------------------: | ---------: | --------------------------------: | --------------: |
| tiny-ui           |   0.31 ms |                   0.16 ms |    0.10 ms |                           0.07 ms |         0.05 ms |
| noise-256         |   4.30 ms |                   2.16 ms |    1.78 ms |                           1.09 ms |         0.78 ms |
| photo-jpeg        |  12.09 ms |                   5.58 ms |    5.62 ms |                           3.17 ms |         3.16 ms |
| ui-1024           |  12.06 ms |                   6.92 ms |    9.63 ms |                           5.16 ms |         5.48 ms |
| noise-1024        |  15.32 ms |                   7.03 ms |    9.54 ms |                           5.06 ms |         5.61 ms |
| identical-1024    |  14.41 ms |                   6.84 ms |    9.95 ms |                           5.11 ms |         5.58 ms |
| ui-1080p          |  26.50 ms |                  14.19 ms |   24.51 ms |                          12.22 ms |        17.78 ms |

Le témoin à tampons tournants copie le même contenu de pixels d’origine dans huit paires de tampons indépendantes. Il aide à distinguer les effets d’adresse et de localité des données de ceux d’un contenu d’image modifié. Dans ce témoin aussi, les contextes de référence sont reconstruits à chaque appel :

| Charge de travail | JS actuel | JS, contexte de référence | SIMD exact | SIMD exact, contexte de référence | Gaussian (Rust) |
| ----------------- | --------: | ------------------------: | ---------: | --------------------------------: | --------------: |
| tiny-ui           |   0.23 ms |                   0.24 ms |    0.10 ms |                           0.14 ms |         0.05 ms |
| noise-256         |   4.29 ms |                   4.00 ms |    1.75 ms |                           2.39 ms |         0.78 ms |
| photo-jpeg        |  12.05 ms |                  10.72 ms |    5.76 ms |                           6.69 ms |         1.81 ms |
| ui-1024           |  12.17 ms |                  13.39 ms |    9.68 ms |                          10.57 ms |         2.79 ms |
| noise-1024        |  15.02 ms |                  13.39 ms |   10.00 ms |                          10.65 ms |         2.75 ms |
| identical-1024    |  13.86 ms |                  13.28 ms |    9.69 ms |                          10.90 ms |         2.79 ms |
| ui-1080p          |  25.51 ms |                  27.71 ms |   24.98 ms |                          25.63 ms |         7.84 ms |

Changer les pixels modifie à la fois la localité et la charge numérique. Les écarts entre les modes ne s’expliquent donc pas uniquement par des succès de cache. La génération du lot d’entrées, les empreintes des octets uniques et les empreintes des références sont conservées. Une passe exploratoire antérieure décalait les deux images indépendamment ; ce protocole final préserve leur relation de retouche locale et ajoute le témoin à pixels identiques et tampons différents.

## Ce que « à chaud » signifie

Toutes les implémentations refont la comparaison à chaque appel chronométré. « À chaud » signifie que l’initialisation du code, de l’instance et de l’espace de travail est terminée ; cela ne signifie pas que les résultats de comparaison sont mémorisés. Seuls les contextes de référence explicitement nommés conservent des données préparées propres à une image, et seul le mode à référence stable tire profit de leur conservation d’un appel à l’autre. La fonction publique actuelle `ssim(a,b)` ne met en cache ni les résultats d’image ni les statistiques de référence.

Trois tours utilisent un nouveau processus Node par implémentation et par mode (60 processus, chacun exécutant sept jeux de test), avec un ordre des processus tournant. Chaque jeu de test compte huit itérations de chauffe, douze échantillons par tour, des lots visant 8 ms et plafonnés à 32, et un ramasse-miettes hors du minuteur. Les médianes utilisent les 36 échantillons. Toutes les lignes sont à score seul, avec les mêmes octets RGBA décodés d’origine, des fenêtres gaussiennes nominales de 11×11 et les constantes par défaut. Les mesures incluent la validation, la préparation, les copies ordinaires des entrées, le filtrage, l’agrégation, les allocations et les reconstructions de cache nécessaires. Elles excluent les imports, le décodage, la génération du lot et l’initialisation unique. Les premiers appels mesurés enregistrés ont lieu après les vérifications préalables d’exactitude et ne mesurent pas un démarrage à froid. Les réglages de threads par défaut sont inchangés ; ce sont des temps réels, pas des coûts CPU normalisés.

## Précision et vérifications indépendantes

Chaque implémentation autre que Rust est vérifiée par rapport au score JavaScript actuel de référence des auteurs, pour chaque paire des lots qui changent ; les scores sont identiques au bit près. Les entrées sont hachées avant et après la mesure. Les médianes des échantillons bruts et les agrégats d’erreur de score sont recalculés lors de la production de ce rapport. Les empreintes des sources et de la liaison sont vérifiées avant et après l’exécution, puis à nouveau pendant la génération du rapport.

Le pipeline gaussien public de Rust, dans la version figée, diffère par son prétraitement et son calcul numérique ; il n’est pas censé renvoyer des scores SSIM identiques. Dans l’exécution séparée sur les 1,167 scores publiés, son erreur maximale par rapport aux scores des auteurs est de 0.1213, contre 8.17e-14 pour le profil des auteurs de SSIM.js. C’est une mesure de fidélité à la référence, pas une affirmation sur le langage Rust ni sur la qualité perceptive en général. Des tests indépendants de moments centrés, de scores négatifs et d’images constantes analytiques complètent les vérifications sur les valeurs publiées.

## Pourquoi 11×11 est spécialisé

La valeur par défaut MATLAB des auteurs est `fspecial('gaussian',11,1.5)` ; voir [la référence conservée](../assets/ssim/ssim.m#L98). Les autres tailles de fenêtre restent des paramètres valides et sont prises en charge par le JavaScript de production. Reproduire leurs résultats publiés par défaut demande précisément la configuration par défaut.

Les noyaux WASM de recherche utilisent des boucles et des tailles d’anneau fixes à 11 coefficients. Le compilateur peut ainsi spécialiser ce cas courant sans changer aucun poids ni aucune position de fenêtre. Le noyau JavaScript de production est générique ; le déroulage expérimental à 11 coefficients en JavaScript n’a pas été retenu, car il n’améliorait pas les performances de façon constante. Un chemin rapide compilé et distribué doit garder une implémentation générique de repli pour les fenêtres, les constantes et les prétraitements personnalisés. Réduire la taille de fenêtre pour gagner en vitesse change la configuration de la comparaison : ce n’est pas une optimisation d’implémentation neutre pour la fidélité.

## Reproduire et inspecter

```sh
node benchmarks/precision/rust-changing.mjs
node scripts/report-rust-changing.mjs
```

Utilisez les dépendances de comparaison existantes du dépôt (privées) et le cœur compilé. Les [exécutions brutes, empreintes d’octets, scores et échantillons d’initialisation](../benchmarks/precision/results/rust-changing.json) contiennent les quatre modes et l’instantané exact des sources. `--quick` est un test de fumée et ne peut pas générer ce rapport. Les implémentations de recherche restent isolées ; ce travail ne modifie ni l’exécution ni l’API et n’écrit rien à distance.
