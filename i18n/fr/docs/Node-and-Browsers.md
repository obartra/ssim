<!-- i18n source=812a95a7b513 -->

# Charger des images dans Node et les navigateurs

SSIM.js compare des pixels RGBA décodés. Le décodage des images reste à la charge de
votre application. Ces exemples ne redimensionnent pas les images. Sharp normalise
l’orientation EXIF ; Canvas utilise la géométrie naturelle décodée par le navigateur.
La mise à l’échelle facultative propre à la comparaison SSIM est distincte du
chargement des images. Le cœur accepte du RGBA décodé ; le point d’entrée facultatif
pour le navigateur ajoute un chargement pratique, sans aucune dépendance à l’exécution.

## API pratique pour le navigateur

```js
import { compareImages, loadImage } from 'ssim.js/browser'

const result = await compareImages('/first.png', '/second.png')
console.log(result.mssim)

// Decode once for repeated calls, benchmarks or worker messages.
const pixels = await loadImage(fileInput.files[0])
```

`loadImage` accepte des URL, des objets File/Blob et des HTMLImageElement, conserve
les dimensions naturelles et libère les URL d’objet temporaires même quand le décodage
échoue. Le chargement des images, l’extraction via Canvas et la politique CORS restent
des opérations du navigateur. Pour un banc d’essai, chargez d’abord les deux
images, puis chronométrez uniquement les appels à l’API `ssim` du cœur. Le
[bac à sable](../demo/README.md) suit ce protocole dans un worker.

## Node.js

Installez un décodeur à part :

```sh
npm install ssim.js sharp
```

Enregistrez ce code sous `compare.mjs`, puis lancez `node compare.mjs first.png second.png` :

```js
import sharp from 'sharp'
import { ssim } from 'ssim.js'

async function readPixels(file) {
  const { data, info } = await sharp(file)
    .rotate()
    .toColourspace('srgb')
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })
  return { width: info.width, height: info.height, data }
}

const files = process.argv.slice(2)
if (files.length !== 2)
  throw new Error('Usage: node compare.mjs before.png after.png')

const [before, after] = await Promise.all(files.map(readPixels))
console.log(ssim(before, after).mssim)
```

Cet exemple compare les canaux RGB et ignore l’alpha, comme l’algorithme du cœur.
Pour comparer la transparence rendue, ajoutez `.flatten({ background: '#ffffff' })`
avant `.ensureAlpha()` pour les deux entrées. Normalisez explicitement les dimensions si
nécessaire ; le redimensionnement modifie la comparaison et doit faire partie de la
politique de test que vous avez choisie.

## Navigateurs

Avec un bundler, utilisez `import { ssim } from 'ssim.js'`. Pour un module natif du
navigateur, servez le fichier compilé `dist/index.mjs` à l’adresse `/vendor/ssim/index.mjs`,
puis utilisez l’import par URL explicite ci-dessous. N’importez pas un nom de paquet npm
nu dans un navigateur sans bundler ni import map. Servez ces fichiers depuis le même site
que votre application.

```js
// example: browser-module
import { ssim } from '/vendor/ssim/index.mjs'

async function readPixels(url) {
  const image = new Image()
  image.crossOrigin = 'anonymous'
  image.src = url
  await image.decode()
  const canvas = document.createElement('canvas')
  canvas.width = image.naturalWidth
  canvas.height = image.naturalHeight
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Canvas 2D is unavailable')
  context.drawImage(image, 0, 0)
  return context.getImageData(0, 0, canvas.width, canvas.height)
}

const [first, second] = await Promise.all([
  readPixels('/first.png'),
  readPixels('/second.png'),
])
console.log(ssim(first, second, { ssim: 'gaussian' }).mssim)
```

Les serveurs d’images d’une autre origine doivent autoriser CORS, sinon la lecture des
pixels du canvas échoue. Le chargement et le décodage sont asynchrones ; la comparaison
est synchrone. Pour les grandes images, exécutez la comparaison dans un worker afin de
garder l’interface réactive. Les différences de décodeur et de gestion des couleurs
peuvent modifier les pixels d’un environnement à l’autre : partagez des images de test
déjà décodées pour vérifier une équivalence numérique exacte.

Pour un simple script, servez plutôt en local le fichier compilé `dist/ssim.web.js`. Sa
variable globale est un objet qui contient la fonction, et non l’import nommé ci-dessus :

```html
<script src="/vendor/ssim/ssim.web.js"></script>
<script>
  const compare = window.ssim.ssim
  // first and second must already be decoded RGBA objects.
  // compare(first, second, { ssim: 'gaussian' })
</script>
```

## Worker dans le navigateur

Enregistrez le code suivant sous `/compare-worker.mjs`, avec le même bundle servi :

```js
// example: worker
import { ssim } from '/vendor/ssim/index.mjs'

self.onmessage = ({ data }) => {
  try {
    self.postMessage({ result: ssim(data.image1, data.image2, data.options) })
  } catch (error) {
    self.postMessage({ error: { name: error.name, message: error.message } })
  }
}
```

Après avoir chargé `first` et `second` avec `readPixels` ci-dessus, lancez une
comparaison :

```js
// example: worker-client
const worker = new Worker('/compare-worker.mjs', { type: 'module' })
try {
  const result = await new Promise((resolve, reject) => {
    worker.addEventListener(
      'message',
      ({ data }) => {
        if (data.error) reject(new Error(data.error.message))
        else resolve(data.result)
      },
      { once: true }
    )
    worker.addEventListener('error', reject, { once: true })
    worker.postMessage({
      image1: first,
      image2: second,
      options: { ssim: 'gaussian' },
    })
  })
  console.log(result.mssim)
} finally {
  worker.terminate()
}
```

Cet exemple utilise délibérément le clonage structuré sans liste de transfert, si bien
que les tampons de pixels de l’appelant restent utilisables. Transférer un ArrayBuffer
le détache de l’expéditeur ; n’ajoutez cette optimisation que si votre application
possède les tampons et peut y renoncer. La mise en place du worker, le clonage et le
décodage ont des coûts distincts des temps de comparaison après échauffement de la
bibliothèque.
