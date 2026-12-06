<!-- i18n source=f9ece808a7a4 -->

# Une autre métrique structurelle peut-elle mieux classer la qualité ?

Cette étude a exécuté en local quatre configurations de métrique fixes sur les 964 enregistrements d’images dégradées LIVE/IVC déjà fournis avec ce dépôt. Elle cherche à savoir si une évaluation multi-échelle, une chrominance explicite et une autre agrégation justifient une métrique de qualité optionnelle séparée. Elle ne modifie pas le score de référence des auteurs dans SSIM.js et n’établit pas la conformité mathématique d’une nouvelle métrique.

## Classement de qualité mesuré

Un Spearman plus élevé signifie un meilleur accord de classement avec les notes humaines existantes. Le DMOS de LIVE est inversé ; le MOS d’IVC est utilisé tel quel. Ce sont des prédictions mesurées et des rangs recalculés, pas des corrélations citées depuis l’auteur d’un paquet.

Corrélations sur tous les échantillons disponibles, avec la couverture indiquée pour chaque métrique :

| Métrique fixe                    | LIVE Spearman (enregistrements) | IVC Spearman (enregistrements) |
| -------------------------------- | ------------------------------: | -----------------------------: |
| SSIM.js Gaussian canonique       |                  0.947904 (779) |                 0.901820 (185) |
| BlazeDiff Rust MS-SSIM           |                  0.950811 (779) |                 0.859713 (185) |
| BlazeDiff Rust Lab / chroma .25  |                  0.922037 (779) |                 0.825639 (185) |
| Même profil Lab + agrégation MAD |                  0.927338 (758) |                 0.851727 (185) |

Le profil MAD échoue sur 21 enregistrements LIVE. Pour comparer les quatre profils sur des enregistrements identiques, le tableau suivant limite LIVE aux 758 enregistrements où chaque profil donne une valeur finie. **La corrélation canonique sur tout LIVE reste de 0.947904 ; la valeur plus basse sur ce sous-ensemble n’est pas une régression de la bibliothèque.** Les intervalles bootstrap ci-dessous portent sur ce sous-ensemble commun.

| Métrique fixe                    | LIVE Spearman | IVC Spearman |
| -------------------------------- | ------------: | -----------: |
| SSIM.js Gaussian canonique       |      0.943774 |     0.901820 |
| BlazeDiff Rust MS-SSIM           |      0.946864 |     0.859713 |
| BlazeDiff Rust Lab / chroma .25  |      0.915726 |     0.825639 |
| Même profil Lab + agrégation MAD |      0.927338 |     0.851727 |

| Jeu de données | Tous les enregistrements | Enregistrements finis communs | Groupes de contenu |
| -------------- | -----------------------: | ----------------------------: | -----------------: |
| LIVE           |                      779 |                           758 |                 29 |
| IVC            |                      185 |                           185 |                 10 |

Sorties non finies par profil : SSIM.js Gaussian canonique : LIVE 0, IVC 0 ; BlazeDiff Rust MS-SSIM : LIVE 0, IVC 0 ; BlazeDiff Rust Lab / chroma .25 : LIVE 0, IVC 0 ; même profil Lab + agrégation MAD : LIVE 21, IVC 0. Dans chaque jeu de données, les corrélations utilisent le même sous-ensemble fini pour les quatre profils. La référence canonique est aussi vérifiée de façon indépendante sur chaque enregistrement original par rapport à sa valeur publiée, et ses corrélations sur le jeu complet concordent avec le rapport de référence précédent.

### Incertitude due au contenu source

Cinq cents échantillons bootstrap appariés par contenu source, graine 20261129, donnent ces intervalles descriptifs à 95% sur les écarts :

| Écart par rapport au SSIM canonique | Intervalle apparié par contenu, LIVE | Intervalle apparié par contenu, IVC |
| ----------------------------------- | -----------------------------------: | ----------------------------------: |
| BlazeDiff Rust MS-SSIM              |                     -0.0004 à 0.0060 |                   -0.0863 à -0.0045 |
| BlazeDiff Rust Lab / chroma .25     |                    -0.0344 à -0.0216 |                   -0.1396 à -0.0175 |
| Même profil Lab + agrégation MAD    |                    -0.0229 à -0.0098 |                   -0.0868 à -0.0143 |

Ces intervalles dépendent des quatre choix de métrique fixes ; ce ne sont ni des intervalles simultanés, ni de nouveaux jugements humains, ni une confirmation sur un nouveau jeu de données. Aucune métrique n’a été ajustée, et aucun poids de chrominance ni paramètre d’agrégation n’a été réglé après observation de cette exécution. Les images LIVE/IVC existantes ont déjà servi à des recherches antérieures ; elles ne peuvent donc pas servir de confirmation externe vierge. Le nombre de groupes de contenu, les exclusions de valeurs non finies et les prédictions brutes restent visibles.

## Ce qui change exactement d’un profil à l’autre

- **SSIM.js canonique :** Gaussian par défaut actuel des auteurs, inchangé, recalculé pour chaque image et vérifié par rapport aux moyennes publiées à 1e-10 près.
- **Rust MS-SSIM figé :** configuration publique par défaut à cinq échelles de @blazediff/ssim-native 6.2.1, avec son agrégation par produit et ses poids par défaut.
- **Lab/chroma :** la chaîne perceptive du même paquet, couleur Lab explicite, poids de chrominance .25 et agrégation par moyenne ; les autres réglages sont les valeurs publiques par défaut.
- **Lab/MAD :** le même profil Lab/chroma avec une agrégation MAD et un poids d’écart de 1.

Les chaînes externes diffèrent par la préparation, la précision, la gestion des échelles, la combinaison des canaux et l’agrégation. Une différence de corrélation ne peut pas être attribuée à un réglage précis comme un effet causal contrôlé. Le poids de chrominance .25 est un choix exploratoire fixe, pas une valeur recommandée ni calibrée de façon universelle. Ces scores proviennent d’autres algorithmes et ne peuvent pas remplacer le SSIM moyen des auteurs en prétendant donner des résultats identiques.

## Conséquences pour la bibliothèque

Conserver le SSIM canonique et ses tests par rapport à la référence publiée comme un contrat clair. Les diagnostics régionaux sur la carte apportent déjà une amélioration mesurable pour la tâche de défauts locaux introduits de [l’étude des applications](Applications.md), sans modifier le calcul du SSIM local. Ils font aussi moins bien que la moyenne sur la tâche de doublons construite ; les différentes politiques d’application doivent donc rester explicites.

Ne traiter une qualité multi-échelle ou sensible à la couleur comme un algorithme optionnel séparé que si elle justifie son coût sur des données indépendantes et dispose d’une référence mathématique validée. Un critère d’adoption crédible comprend des résultats par type de distorsion et une validation par groupes de sources sur KADID-10k ou BAPPS ; le gain antérieur du modèle appris sur LIVE et sa régression sur IVC montrent déjà pourquoi optimiser un seul corpus ne suffit pas. Les performances, l’initialisation, la taille du bundle et le comportement RGB, alpha et gestion des couleurs doivent être mesurés sur des appels publics complets avant toute livraison.

Le cœur destiné aux utilisateurs reste du JavaScript sans dépendance. Cette expérience n’a ajouté aucune dépendance Rust ou native, aucun modèle appris, aucun poids de chrominance, aucune nouvelle agrégation par défaut ni aucune API publique. Les temps par appel des données brutes couvrent des appels complets sur du RGBA décodé, mais ce sont des diagnostics, pas une comparaison isolée de débit. Les [mesures de performance existantes](Rust-changing-images.md) restent distinctes.

## Reproduire et examiner

Utilisez les installations existantes des comparateurs, à la racine et privées, ainsi que l’environnement d’analyse NumPy/SciPy figé décrit dans les [dépendances de référence](../generate/reference-requirements.txt).

```sh
node benchmarks/applications/quality-variants.mjs
python scripts/analyze-application-quality.py
node scripts/report-application-quality.mjs
```

[Prédictions brutes, empreintes encodées et décodées et options fixes](../benchmarks/applications/results/quality-variants.json) ; [corrélations et bootstrap apparié](../benchmarks/applications/results/quality-analysis.json). Les sources et le binaire natif sont hachés avant et après l’exécution ; la génération du rapport les vérifie à nouveau et recalcule Spearman de façon indépendante en JavaScript pour le comparer aux résultats de SciPy. L’utilisation de ces jeux de données n’ajoute pas leurs images aux paquets destinés aux utilisateurs et ne modifie pas leur provenance.
