<!-- i18n source=29c8286bd5a8 -->

# Commencez avec deux images.

SSIM.js compare la structure d’images alignées. Utilisez-le pour mesurer la qualité d’une compression, examiner les effets d’un traitement d’image ou étudier des différences entre captures d’écran.

<div class="callout">Vous découvrez SSIM ? <a href="./#explorer">Regardez l’introduction visuelle</a>, puis essayez un exemple ou vos propres images dans le <a href="./playground.html">bac à sable</a>. Vos images restent dans votre navigateur.</div>

**Vous utilisez déjà SSIM.js ?** Commencez par le [guide de mise à niveau](docs/Migration.md) : il donne des exemples avant/après et les étapes propres à chaque version.

## Installation

```sh
npm install ssim.js
```

Node 22.14+ ou un navigateur evergreen : les versions stables actuelle et précédente de Chrome, Edge, Firefox et Safari. Le build cible ES2022, et les navigateurs plus anciens ne sont pas testés. Aucune dépendance à l’exécution. Les builds ESM et CommonJS et les déclarations TypeScript sont inclus.

## Dans un navigateur

Avec un bundler, comparez directement des URL ou des fichiers d’images :

```js
import { compareImages } from 'ssim.js/browser'

const result = await compareImages('/before.png', '/after.png')
console.log(result.mssim)
```

`compareImages` accepte des URL, des objets `File`/`Blob` et des `HTMLImageElement`. Les images doivent avoir les mêmes dimensions. Les URL d’une autre origine exigent une autorisation CORS.

<details>
<summary>Sans bundler</summary>

Servez le dossier `dist` du paquet avec votre site :

```html
<script type="module">
  import { compareImages } from './dist/browser.mjs'
  const { mssim } = await compareImages('./before.png', './after.png')
  document.querySelector('#score').textContent = mssim
</script>
<p id="score"></p>
```

Passez par un serveur HTTP au lieu d’ouvrir le HTML comme fichier local.

</details>

## Dans Node.js

Le cœur travaille sur des pixels. Pour ouvrir des fichiers, installez à part un décodeur comme `sharp` :

```sh
npm install sharp
```

```js
import sharp from 'sharp'
import { ssim } from 'ssim.js'

async function pixels(file) {
  const { data, info } = await sharp(file)
    .rotate()
    .toColourspace('srgb')
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })
  return { width: info.width, height: info.height, data }
}

const [before, after] = await Promise.all([
  pixels('before.png'),
  pixels('after.png'),
])
console.log(ssim(before, after).mssim)
```

Enregistrez ce code sous `compare.mjs` et lancez `node compare.mjs`. Il normalise l’orientation, mais ne redimensionne, ne recadre ni n’aligne les images.

<details>
<summary>Vous avez déjà les pixels ? Utilisez directement le cœur.</summary>

```js
import { ssim } from 'ssim.js'

const image = {
  width: 16,
  height: 16,
  data: new Uint8ClampedArray(16 * 16 * 4).fill(255),
}
console.log(ssim(image, image).mssim) // 1
```

Passez `{ width, height, data }` avec exactement `width * height * 4` octets. `Uint8Array`, `Uint8ClampedArray`, le `Buffer` de Node et l’`ImageData` du navigateur sont pris en charge. L’alpha est ignoré : si la transparence compte, composez les deux images sur le même fond.

CommonJS : `const { ssim } = require('ssim.js')`.

</details>

## Lire le résultat

| Champ         | Ce que vous obtenez                                                                                                                                                |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `mssim`       | Similarité structurelle moyenne. Plus elle est élevée, plus les images se ressemblent ; des entrées identiques obtiennent 1. Les valeurs négatives sont possibles. |
| `performance` | Durée de la comparaison en millisecondes, préparation comprise, décodage des images exclu.                                                                         |
| `ssim_map`    | La carte de similarité : les scores locaux, seulement si vous demandez `{ map: true }`.                                                                            |

Un score n’est **pas un pourcentage**, ni un seuil universel de réussite ou d’échec. Calibrez vos seuils sur des exemples tirés de votre propre application. Une moyenne élevée peut masquer une petite retouche ; utilisez la carte de similarité ou des différences de pixels quand ces retouches comptent.

## Trouver les différences locales

```js
const { mssim, ssim_map } = ssim(before, after, { map: true })
// ssim_map: { width, height, data } — scores in row-major order
```

Par défaut, la sélection automatique d’échelle des auteurs s’exécute avant la comparaison. Utilisez `{ map: true, downsample: false }` pour des fenêtres locales en pleine résolution. Les fenêtres doivent tenir dans l’image. Les dimensions de la carte diffèrent de celles de l’entrée, car seules les fenêtres complètes reçoivent un score.

<details>
<summary>Quel algorithme choisir ?</summary>

Gaussian, l’algorithme par défaut, donne les chiffres des auteurs : il reproduit leurs 1,167 scores publiés à 8.17 × 10<sup>−14</sup> près. Choisissez-le quand un score doit correspondre à des résultats publiés, à d’autres outils ou à des seuils tirés d’articles.

Weber renonce à cette correspondance pour gagner du temps. Sur les mêmes paires d’images, il prend 35% du temps de Gaussian. Ses scores s’écartent des scores publiés de 0.024 en moyenne et jusqu’à 0.154 : les seuils ne se transposent donc pas. Il classe la qualité des images à peu près aussi bien que Gaussian sur le jeu de données LIVE (Spearman 0.947 contre 0.948) et moins bien sur IVC (0.849 contre 0.902).

| Algorithme | Choisissez-le quand                                        | Sélectionnez-le avec            |
| ---------- | ---------------------------------------------------------- | ------------------------------- |
| `gaussian` | Le score doit correspondre aux résultats publiés           | `ssim(a, b)`                    |
| `weber`    | Le temps par comparaison compte plus que la correspondance | `ssim(a, b, { ssim: 'weber' })` |

Consultez la page [algorithmes](docs/Algorithms.md) pour tous les chiffres et la façon dont ils ont été mesurés. `mssim` signifie SSIM moyen ; ce n’est pas l’algorithme distinct MS-SSIM.

</details>

## Aller plus loin

- [API et toutes les options](docs/Usage.md)
- [Workers dans le navigateur, chargement et TypeScript](docs/Node-and-Browsers.md)
- [Guide de mise à niveau](docs/Migration.md)
- [Applications pratiques et cas d’échec](docs/Applications.md)
- [Questions fréquentes](docs/FAQ.md)
- [Recherche : comment les résultats sont validés](research.md)

Consultez le [journal des modifications](CHANGELOG.md) pour savoir ce qui a changé dans chaque version v5.
