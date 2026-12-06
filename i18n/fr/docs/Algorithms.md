<!-- i18n source=a8c169729bc3 -->

# Choisir un algorithme

SSIM.js propose deux algorithmes. Gaussian donne les chiffres des auteurs. Weber renonce à cette correspondance pour gagner du temps. Cette page chiffre ce compromis.

|                                                                      | `gaussian` (par défaut)                                                                                | `weber`                                                                         |
| -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------- |
| Choisissez-le quand                                                  | Le score doit correspondre à des résultats publiés, à d’autres outils ou à des seuils tirés d’articles | Le temps par comparaison compte plus que la correspondance aux valeurs publiées |
| Écart aux 1,167 scores publiés par les auteurs                       | Moyenne 6.08 × 10<sup>−15</sup>, au plus 8.17 × 10<sup>−14</sup>                                       | Moyenne 0.024, au plus 0.154                                                    |
| Concordance de rang avec les évaluations humaines, LIVE (779 images) | Spearman 0.948                                                                                         | Spearman 0.947                                                                  |
| Concordance de rang avec les évaluations humaines, IVC (185 images)  | Spearman 0.902                                                                                         | Spearman 0.849                                                                  |
| Temps médian par appel sur ces paires                                | 13.0 ms                                                                                                | 4.7 ms, 35% de Gaussian                                                         |
| Fenêtre locale                                                       | Gaussienne 11×11, sigma 1.5                                                                            | Boîte uniforme 11×11                                                            |

Sélectionnez Weber avec `ssim(a, b, { ssim: 'weber' })`. Les deux scores ne sont pas interchangeables : un seuil réglé sur l’un ne vaut pas pour l’autre.

## Ce que signifient les chiffres

**L’écart aux scores publiés** est la différence absolue entre le score de chaque algorithme et le score publié par les auteurs pour la même paire d’images, sur leurs résultats LIVE et IVC. Gaussian concorde à la précision du calcul flottant près. Weber est une autre configuration de la métrique : son écart est une propriété de l’algorithme, pas une erreur.

**La concordance de rang** est la corrélation de Spearman entre les scores d’un algorithme et les évaluations de qualité que des personnes ont données aux mêmes images dégradées. Plus elle est élevée, plus l’algorithme classe les images comme le font les gens. Ce n’est pas un pourcentage de prédictions correctes. Sur LIVE, les deux algorithmes sont à 0.002 l’un de l’autre. Sur IVC, Weber est inférieur de 0.053.

**Le temps** est la médiane d’appels qui ne renvoient que le score, sur des pixels décodés, mesurée avec Node 22.23 sur un Intel Xeon à 2.30 GHz. Les temps absolus dépendent de la machine et de la taille des images : c’est le rapport qu’il faut retenir. Lancez la mesure dans le [bac à sable](../demo/README.md) pour mesurer les deux algorithmes sur votre propre appareil.

Concordance de rang par type de distorsion sur LIVE (Spearman) :

| Distorsion            | Images | Gaussian | Weber |
| --------------------- | -----: | -------: | ----: |
| JPEG 2000             |    169 |    0.961 | 0.960 |
| JPEG                  |    175 |    0.976 | 0.976 |
| Bruit blanc           |    145 |    0.969 | 0.960 |
| Flou gaussien         |    145 |    0.952 | 0.956 |
| Évanouissement rapide |    145 |    0.956 | 0.954 |

[Rapport brut](benchmarks/algorithm-choice.json). Reproduisez-le avec `npm run benchmark:algorithms`.

## Comment chacun calcule

Gaussian utilise des fenêtres gaussiennes denses 11×11 de sigma 1.5, la luminance MATLAB, la sélection d’échelle des auteurs et l’agrégation par moyenne. Il filtre de façon séparable et symétrique pour les fenêtres impaires, et directement pour les fenêtres paires explicites. Tous les coefficients gaussiens sont conservés. Des tests indépendants sur les moments centrés couvrent chaque position de la carte locale. Consultez [Fidélité à la référence](Reference-fidelity.md).

Weber utilise des fenêtres uniformes calculées à partir de sommes glissantes, une luminance entière, sa propre origine de sous-échantillonnage et des moments locaux quantifiés à 1/1024. Des sommes larges évitent le débordement pour les grandes fenêtres. Le sous-échantillonnage automatique convertit les pixels en luminance avant la moyenne, et Weber arrondit les échantillons conservés à des entiers. L’alpha est ignoré. Consultez [Utilisation](Usage.md) pour les réglages de prétraitement et la géométrie des fenêtres.

Les deux renvoient un score par défaut et une carte de similarité avec `{ map: true }`.

## Vérification

Le contrôle de publication vérifie les 1,167 scores des auteurs pour Gaussian. Il compare Weber à des résultats de référence figés sur 1,201 paires d’images, pour les deux réglages de niveaux de gris et chaque valeur de la carte locale. Les zones Gaussian à constantes nulles suivent la règle par morceaux des auteurs. Weber peut renvoyer des scores indéfinis pour des entrées dégénérées.
