<!-- i18n source=964e03c8c6df -->

# Ton éditorial

SSIM.js écrit comme il mesure : simplement, avec le chiffre à l’appui et la limite énoncée.

Cette page définit ce ton. Il s’applique au site, au README, à la description du paquet, aux textes de l’interface et aux messages d’erreur.

## Comment SSIM.js se présente

Reprenez ces phrases telles quelles. Ne les reformulez pas d’une page à l’autre.

| Longueur      | Phrase                                                                                                                                                                                                                                                                                                         |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Slogan        | Structural image similarity for JavaScript                                                                                                                                                                                                                                                                     |
| Une phrase    | SSIM.js gives two images one similarity score and a map of where they differ.                                                                                                                                                                                                                                  |
| Un paragraphe | SSIM.js is a JavaScript library that measures structural similarity (SSIM) between two images. It returns one score and, on request, a map of where the images differ. It runs in Node.js and browsers with no runtime dependencies, and its default algorithm reproduces the authors’ 1,167 published scores. |

## D’où il vient

Les grands projets frontend open source se présentent tous de la même façon : une phrase qui nomme l’outil et dit à quoi il sert.

| Projet     | Sa propre phrase                                    |
| ---------- | --------------------------------------------------- |
| React      | « The library for web and native user interfaces »  |
| Next.js    | « The React Framework for the Web »                 |
| Vite       | « The Build Tool for the Web »                      |
| Astro      | « The web framework for content-driven websites »   |
| TypeScript | « TypeScript is JavaScript with syntax for types. » |
| Biome      | « One toolchain for your web project »              |

Trois autres habitudes reviennent sur ces sites. Les titres de section sont des instructions adressées au lecteur. Les boutons nomment la page qu’ils ouvrent. Une affirmation sur la vitesse ou la compatibilité s’accompagne de son pourcentage ou de la machine utilisée.

Certains s’appuient aussi sur des adjectifs comme « blazing » ou « versatile ». Une bibliothèque de mesure ne peut pas se les permettre. SSIM.js garde donc la structure et remplace les adjectifs par des chiffres.

## Règles

1. **Dites d’abord ce que c’est.** Ouvrez une page avec l’une des phrases ci-dessus, ou avec une phrase construite de la même façon : l’objet, puis son usage.
2. **Commencez par le verbe.** Dites au lecteur quoi faire ou ce qui se passe. Adressez-vous au lecteur avec « you ». Le sujet est SSIM.js ou l’objet lui-même, jamais « we ».
3. **Écrivez des phrases courtes, au présent.** Deux phrases courtes valent mieux qu’une longue. Les phrases sans verbe sont réservées aux titres.
4. **Donnez le chiffre.** Une affirmation sur la taille, la vitesse ou la précision s’accompagne de son chiffre et de ses conditions. Sans mesure, pas d’affirmation. Évitez ces mots sauf si un chiffre les accompagne : fast, faster, small, accurate, robust, simple, easy, just, carefully, very.
5. **Énoncez la limite à côté de l’affirmation.** « A score is not a percentage. » « Agreement to floating-point precision, not a promise of bitwise identity. »
6. **Un seul nom par chose.** Utilisez le glossaire ci-dessous.
7. **Les libellés disent ce qui se passe.** Un verbe suivi d’un complément, avec une majuscule initiale seulement : « Compare images », « Load image », « Read the guide ». Un message d’erreur dit comment s’en sortir.
8. **Décrivez ce qui est, pas ce qui était.** Dites ce que fait une chose aujourd’hui. Les versions antérieures et les options supprimées ont leur place dans le journal des modifications, le guide de migration et l’archive de `docs/history`. Une exception apporte ses propres chiffres : la comparaison de vitesse chronomètre ssim.js 3.5.0 et 4.0.1, pour que le lecteur puisse juger de l’intérêt de la mise à niveau.

## Glossaire

| Écrire                            | Pour                                                                                                               | Pas                                                       |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------- |
| SSIM.js                           | La bibliothèque                                                                                                    | « ssim.js » dans le texte, « the tool »                   |
| SSIM                              | La métrique. Écrire « structural similarity » à la première mention sur une page                                   | « SSIM index »                                            |
| score                             | Le résultat. « Mean SSIM » à la première mention ; `mssim` dans le code                                            | « rating », « percentage »                                |
| similarity map                    | Les scores par fenêtre ; `ssim_map` dans le code                                                                   | « heatmap », « local map », « numeric map »               |
| algorithm                         | Gaussian ou Weber. « Profile » seulement dans les pages de référence, pour un algorithme et ses valeurs par défaut | « mode », « variant »                                     |
| playground                        | La comparaison interactive, sur sa propre page                                                                     | « demo »                                                  |
| explorer                          | Les vignettes de la page d’accueil qui partagent une même erreur par pixel                                         | « widget », « visualizer »                                |
| the authors                       | Wang, Bovik, Sheikh et Simoncelli ; « the authors’ reference » pour leur code et leurs scores                      | « upstream », « the original »                            |
| reference image, comparison image | Les deux entrées                                                                                                   | « first », « second »                                     |
| Guide, Research                   | Les deux sections du site                                                                                          | « Developer guide », « Evidence », « Research & results » |

## Mise en forme

- Majuscule initiale seulement pour les titres et les boutons.
- Des chiffres pour tout ce qui est mesuré ou compté : 1,167 scores, 27 échantillons, 3 tours.
- Les dimensions sont compactes : des fenêtres 11×11, une image 256×256. La multiplication est espacée : 8.17 × 10<sup>−14</sup>.
- Une espace entre un nombre et son unité : 3.92 KiB, 12 ms.
- Guillemets et apostrophes typographiques dans le texte. Guillemets droits dans le code.
- Pas de point d’exclamation.
- Le texte d’un lien nomme sa destination : « Read the research », pas « learn more ».

## Avant et après

| Avant                                                                         | Après                                                                                              | Règle |
| ----------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- | ----- |
| We reproduce the authors’ published scores.                                   | SSIM.js reproduces the authors’ 1,167 published scores.                                            | 2, 4  |
| Weber is the faster dense-box alternative.                                    | Weber takes 35% of Gaussian’s time. Its scores differ from the published ones by 0.024 on average. | 4     |
| Dense box windows; the previous default pipeline.                             | Uniform windows computed from rolling sums.                                                        | 8     |
| Images must have matching dimensions. This demo does not resize or crop them. | Load two images with the same dimensions. The playground does not resize or crop.                  | 6, 7  |
| Small library. Carefully checked.                                             | Small library. Checked against the published scores.                                               | 4     |
| Explore the research                                                          | Read the research                                                                                  | 7     |
