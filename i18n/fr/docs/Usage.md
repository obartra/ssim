<!-- i18n source=968d0030c785 -->

# Utilisation

```js
import { ssim } from 'ssim.js'
const { mssim, performance } = ssim(image1, image2, options)
// Request local scores when needed:
const { ssim_map } = ssim(image1, image2, { ...options, map: true })
```

`image1` et `image2` sont des objets RGBA décodés avec des `width` et `height` entiers
positifs identiques, et un `Uint8ClampedArray` ou un `Uint8Array` (y compris le `Buffer` de Node) nommé `data` contenant
`width * height * 4` valeurs. Utilisez l’`ImageData` du navigateur, ou construisez la
même forme à partir d’un décodeur. Un chemin, une URL ou un tampon d’image encodée n’est
pas un objet de données d’image. Décodez d’abord ; le chargement se fait en dehors de
l’API de comparaison synchrone.

L’alpha ne participe pas à la conversion en niveaux de gris. Pour des comparaisons
sensibles à la transparence, composez d’abord les deux images sur le même fond. Alignez
les images et appliquez la même orientation et la même gestion des couleurs dans votre
décodeur. SSIM ne recale pas les images, ne détecte pas d’objets et ne compense pas les
décalages.

## Choisir un algorithme

Par défaut, l’algorithme est Gaussian avec les réglages de référence des auteurs :
`ssim: 'gaussian'`, `rgb2grayVersion: 'matlab'` et `downsample: 'wang'`.
`{ ssim: 'weber' }` sélectionne Weber, qui a ses propres valeurs par défaut :
`rgb2grayVersion: 'integer'` et `downsample: 'original'`. Consultez
[Algorithmes](Algorithms.md) pour le coût de chaque choix, ainsi que
[Fidélité à la référence](Reference-fidelity.md).

Par défaut, le résultat contient le score moyen. `map: true` ajoute la carte numérique
locale ; l’omettre ne change ni le calcul du score ni sa précision.

## Options

| Option            | Défaut       | Valeurs acceptées / comportement                                            |
| ----------------- | ------------ | --------------------------------------------------------------------------- |
| `map`             | `false`      | Booléen ; alloue et renvoie la carte locale seulement si vrai               |
| `ssim`            | `'gaussian'` | `'gaussian'`, `'weber'`                                                     |
| `windowSize`      | `11`         | Taille de la fenêtre locale ; utilisez un entier positif                    |
| `k1`              | `0.01`       | Première constante de stabilité, positive ou nulle                          |
| `k2`              | `0.03`       | Seconde constante de stabilité, positive ou nulle                           |
| `bitDepth`        | `8`          | Profondeur de canal utilisée pour les constantes de plage dynamique         |
| `downsample`      | `'wang'`     | `'wang'`, `'original'` ou `false` ; `'fast'` équivaut à `false`             |
| `maxSize`         | `256`        | Paramètre d’échelle utilisé par le sous-échantillonnage `wang` / `original` |
| `rgb2grayVersion` | `'matlab'`   | `'integer'`, `'original'` ou `'matlab'`                                     |

Les valeurs par défaut indiquées sont celles de Gaussian. Gaussian correspond à la
référence des auteurs ; Weber utilise des fenêtres en boîte denses et prend moins de
temps. Leurs scores ne sont pas interchangeables. Toute autre valeur de `ssim` lève
`TypeError`.

Le sous-échantillonnage `original` applique un filtre passe-bas et un pas entier
calculé à partir de la taille de l’image et de `maxSize` ; il ne garantit pas une
limite stricte sur les dimensions de sortie. `false` saute cette étape, tout comme
`'fast'`. Le paquet ne redimensionne jamais une image au chargement.

`bitDepth` agit sur les constantes de stabilité, pas sur le décodage ni sur le
stockage des données. Le modifier ne convertit pas une entrée 8 bits en données plus
précises. Des constantes de stabilité nulles peuvent créer des divisions indéfinies
dans Weber. Le profil `gaussian` conserve la règle par morceaux des auteurs pour les
zones dégénérées. Gardez les valeurs par défaut, sauf pour reproduire une configuration
de référence précise.

## Sous-échantillonnage et taille de la carte

Pour `original` et `wang`, le pas vaut
`max(1, round(min(width,height) / (maxSize ?? 256)))`. Les dimensions conservées
sont `ceil(width / stride)` par `ceil(height / stride)`. `maxSize` ne borne pas la
plus grande dimension. Une carte dense k×k a ensuite pour largeur et hauteur les
dimensions conservées moins k plus un. Les deux algorithmes conservent la taille de
fenêtre demandée.

Les deux modes automatiques diffèrent par l’origine de la fenêtre de moyenne pour les
pas pairs. `wang` suit le code MATLAB des auteurs ; `original` est le réglage par
défaut de Weber. Les deux convertissent le RGB en luminance arrondie sur un octet avant
la moyenne. Seul Weber arrondit ensuite les échantillons moyennés à des entiers.
`false` et `'fast'` laissent les pixels à leur échelle ; effectuez explicitement tout
redimensionnement souhaité avant la comparaison.

## Résultats

| Champ         | Signification                                                                                     |
| ------------- | ------------------------------------------------------------------------------------------------- |
| `mssim`       | Score de similarité structurelle moyen ; ce n’est pas la métrique multi-échelle distincte MS-SSIM |
| `ssim_map`    | `{ width, height, data }` avec les scores locaux par lignes, présent seulement avec `map: true`   |
| `performance` | Durée écoulée de la comparaison en millisecondes, décodage exclu                                  |

Les dimensions de la carte dépendent du sous-échantillonnage et de l’implémentation.
Ne supposez pas que la carte a les mêmes dimensions que l’entrée. Un score de `1`
indique une similarité maximale dans la configuration, pas une preuve d’égalité RGBA
exacte. Les scores négatifs sont possibles ; les scores ne sont pas des pourcentages.
Il n’existe pas de seuil universel de qualité acceptable.

Les deux algorithmes lèvent `RangeError` si l’une des dimensions effectives de l’image
après sous-échantillonnage est inférieure à `windowSize`.

## Validation

SSIM.js rejette les objets image mal formés, le stockage autre qu’en octets, les
dimensions différentes et les tampons dont la longueur n’est pas exactement
`width * height * 4`. Les deux dimensions et le nombre d’octets RGBA doivent être des
entiers sûrs positifs. Les vues d’octets issues d’un autre realm et les vues sur des
tampons sous-jacents plus grands sont acceptées ; la longueur de la vue détermine le
nombre de pixels. La validation ne copie pas les pixels d’entrée.

Les noms d’options inconnus et les valeurs d’énumération invalides lèvent `TypeError`.
Les options numériques doivent être finies : `k1` et `k2` sont positifs ou nuls et ne
doivent pas faire déborder leurs constantes de stabilité au carré ; `windowSize` et
`maxSize` sont des entiers sûrs positifs ; `bitDepth` est un entier de 1 à 32. Un
`maxSize: undefined` explicite conserve le repli par défaut du sous-échantillonnage.
Les valeurs indéfinies sont invalides pour les autres options numériques, plutôt que
de remplacer silencieusement les valeurs par défaut et de propager NaN.

Les types d’objet, de données ou d’énumération mal formés produisent `TypeError` ; les
dimensions, longueurs et options numériques invalides, ainsi que les fenêtres trop
grandes, produisent `RangeError`. Les messages indiquent l’entrée ou l’option en cause.
Les tableaux d’entrée et l’objet d’options ne sont jamais modifiés. Les constantes de
stabilité nulles restent disponibles pour un usage de référence ou UQI. Les
comparaisons Weber dégénérées peuvent avoir des résultats indéfinis ; Gaussian utilise
la règle par morceaux des auteurs.

Pour reproduire un résultat, notez la version du paquet, les pixels décodés, les
dimensions, l’algorithme, la conversion en niveaux de gris, la fenêtre, les constantes
de stabilité, la profondeur de bits et les réglages de redimensionnement et de
sous-échantillonnage. Pour mesurer le temps, chronométrez plusieurs comparaisons après
échauffement sur l’appareil cible ; le champ `performance` n’est pas un résultat de
banc d’essai transposable.

Les deux algorithmes utilisent la taille de fenêtre demandée, y compris les tailles
paires.

Les comparaisons Weber à grande fenêtre utilisent des tampons de sommes larges, si bien
que leurs sommes ne débordent pas des entiers 32 bits. Consultez les
[notes sur les performances](Performance.md).

## Profil de référence des auteurs

Utilisez `{ ssim: 'gaussian' }` pour reproduire la configuration du SSIM gaussien des
auteurs. Ce choix sélectionne `rgb2grayVersion: 'matlab'` et `downsample: 'wang'`,
sauf réglage explicite contraire. Weber garde ses propres réglages de prétraitement par
défaut. Les fenêtres gaussiennes paires explicites conservent la taille demandée.
Consultez [Fidélité à la référence](Reference-fidelity.md) pour le contrat complet sur
les scores publiés et la précision numérique.
