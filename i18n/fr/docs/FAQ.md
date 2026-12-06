<!-- i18n source=093d8dd76a5d -->

# Questions fréquentes

## Quelle version ce guide décrit-il ?

SSIM.js 5. Gaussian est l’algorithme par défaut et Weber l’alternative. Si vous
faites une mise à niveau, lisez le [guide de mise à niveau](Migration.md).

## Quelles entrées SSIM.js accepte-t-il ?

Deux objets RGBA décodés, avec des `width`/`height` entiers positifs identiques et
exactement `width * height * 4` octets dans `data`. L’`ImageData` du navigateur,
`Uint8Array`, `Uint8ClampedArray` et le `Buffer` de Node conviennent. Décodez d’abord
les fichiers et les URL ; la comparaison elle-même est synchrone. Consultez les
[exemples de chargement d’images](Node-and-Browsers.md).

L’alpha est ignoré. Si la transparence rendue compte, composez les images transparentes
sur le même fond avant la comparaison. Appliquez la même orientation, la même gestion
des couleurs et les mêmes dimensions aux deux images. La bibliothèque ne les aligne
pas et ne les redimensionne pas.

## Quel algorithme choisir ?

| Objectif                                                                | Sélection               |
| ----------------------------------------------------------------------- | ----------------------- |
| Retrouver les scores publiés par les auteurs                            | `ssim(a, b)` par défaut |
| Passer moins de temps par comparaison et accepter des scores différents | `{ ssim: 'weber' }`     |

Weber prend 35% du temps de Gaussian et ses scores s’écartent des scores publiés
de 0.024 en moyenne. La page [Algorithmes](Algorithms.md) donne tous les chiffres,
y compris la concordance avec les évaluations humaines ; la page
[Fidélité à la référence](Reference-fidelity.md) donne la configuration exacte.

## Le paquet npm inclut-il une CLI pour les fichiers d’images ?

Le manifeste actuel du paquet n’expose aucune CLI de chargement d’images. Utilisez
l’exemple exécutable pour Node de la page [Node et navigateurs](Node-and-Browsers.md).
Les commandes `research` et de validation du dépôt sont des outils de développement
et de reproduction, pas une API publique de chargement d’images de remplacement.

## Où est la carte locale ?

Le résultat par défaut contient le score moyen. Demandez `{ map: true }` pour inclure
`ssim_map`. Toutes les fenêtres locales nécessaires contribuent quand même aux
résultats sans carte : c’est un choix de sortie et d’allocation, pas un algorithme
SSIM clairsemé ou approché.

## Le score est-il un pourcentage ? Peut-il être négatif ?

SSIM est une mesure de similarité, pas un pourcentage ni une probabilité. Une
covariance négative peut produire des scores négatifs ; un damier au contraste
inversé en est un exemple analytique. Ne bornez pas les valeurs renvoyées avant une
validation numérique. Un score moyen plus élevé indique en général une plus grande
similarité dans la configuration choisie.

Il n’existe pas de seuil universel de réussite ou d’échec. Calibrez-le à partir
d’exemples représentatifs et des types de changements que votre application juge
acceptables.

## Un score de 1 prouve-t-il que tous les pixels sont identiques ?

Non. L’alpha est ignoré ; des couleurs différentes peuvent donner la même luminance ;
le sous-échantillonnage et le choix des fenêtres peuvent masquer des différences
locales. D’autres bibliothèques peuvent aussi utiliser d’autres règles d’agrégation.
Si l’égalité exacte des octets est requise, comparez directement les tampons décodés.
SSIM répond à une question de similarité structurelle.

## mssim signifie-t-il SSIM multi-échelle ?

Non. Le champ de résultat `mssim` est la **moyenne des scores SSIM locaux**. Ce n’est
pas MS-SSIM, l’algorithme multi-échelle distinct. Les fichiers de recherche MS-SSIM et
IW-SSIM de ce dépôt n’ajoutent pas ces algorithmes à l’API d’exécution.

## maxSize limite-t-il les deux dimensions de l’image ?

Non. Avec le sous-échantillonnage automatique, le pas dépend de la plus petite
dimension ; `maxSize` est un paramètre d’échelle, pas une garantie de taille de sortie.
Une image 512×512 avec `maxSize: 256` utilise un pas de 2, conserve 256×256
échantillons et produit une carte 246×246 avec une fenêtre dense de 11 pixels. Une
image 256×1024 utilise un pas de 1 et conserve ses dimensions. Utilisez
`downsample: false` pour garder tous les échantillons d’entrée, au prix d’un calcul
supplémentaire.

## Pourquoi une petite image lève-t-elle RangeError ?

Les fenêtres de Gaussian et de Weber doivent tenir dans l’image après le
sous-échantillonnage. Les deux conservent les tailles paires demandées. Consultez la
page [Utilisation](Usage.md) pour les règles de validation.

## Pourquoi des navigateurs ou des décodeurs donnent-ils des scores différents ?

Comparez d’abord les octets RGBA décodés, puis la version du paquet, le profil, la
conversion en niveaux de gris, le sous-échantillonnage et les réglages de fenêtre. La
gestion des couleurs, l’orientation et la composition de l’alpha peuvent modifier les
entrées. Partager une image de test déjà décodée isole la bibliothèque des différences
entre décodeurs.

## Faut-il du WASM ou un exécutable natif ?

Non. La bibliothèque est du JavaScript synchrone sans aucune dépendance à
l’exécution. Les essais WASM et Go du projet ont été mesurés puis écartés, car
ils ne justifiaient pas leur intégration. Cela n’établit pas que toute conception WASM
possible serait plus lente. Les comparaisons SIMD externes ont d’autres contrats de
précision et de sortie. Consultez la page [Performances](Performance.md).

## Comment garder une interface de navigateur réactive ?

Exécutez les grandes comparaisons dans un worker. Le chargement et le décodage
peuvent être asynchrones, mais `ssim` lui-même est synchrone.
L’[exemple de worker](Node-and-Browsers.md#browser-worker) sort la comparaison du thread
principal. Le résultat `performance` est une durée écoulée approximative en
millisecondes, pas une garantie de performance transposable.

## Quels navigateurs sont pris en charge ?

Les navigateurs evergreen : les versions stables actuelle et précédente de Chrome,
Edge, Firefox et Safari. Le build cible ES2022, et les navigateurs plus anciens ne
sont pas testés.

La CI exécute les builds ESM et script dans les versions actuelles de Chromium, Firefox
et WebKit via Playwright, et dans Safari sur macOS. Consultez
[Comment SSIM.js est vérifié](Validation.md#browsers).
