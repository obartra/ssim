<!-- i18n source=812a95a7b513 -->

# Cargar imágenes en Node y en navegadores

SSIM.js compara píxeles RGBA decodificados. La decodificación de imágenes queda en tu aplicación. Estos ejemplos no redimensionan las imágenes. Sharp normaliza la orientación EXIF; Canvas usa la geometría natural que decodifica el navegador. El escalado opcional que SSIM aplica al comparar es independiente de la carga de imágenes. El núcleo acepta RGBA decodificado; la entrada opcional para navegadores añade funciones de carga sin dependencias en tiempo de ejecución.

## API de conveniencia para navegadores

```js
import { compareImages, loadImage } from 'ssim.js/browser'

const result = await compareImages('/first.png', '/second.png')
console.log(result.mssim)

// Decode once for repeated calls, benchmarks or worker messages.
const pixels = await loadImage(fileInput.files[0])
```

`loadImage` acepta URL, objetos File/Blob y elementos HTMLImageElement, conserva las dimensiones naturales y libera las URL de objeto temporales incluso cuando la decodificación falla. La carga de imágenes, la extracción con Canvas y la política CORS siguen siendo operaciones del navegador. Para medir tiempos, carga primero las dos imágenes y después cronometra solo las llamadas a la API `ssim` del núcleo. La [zona de pruebas](../demo/README.md) sigue este protocolo en un worker.

## Node.js

Instala un decodificador aparte:

```sh
npm install ssim.js sharp
```

Guárdalo como `compare.mjs` y ejecuta `node compare.mjs first.png second.png`:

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

Este ejemplo compara los canales RGB e ignora el alfa, igual que el algoritmo del núcleo. Para comparar cómo se ve la transparencia, añade `.flatten({ background: '#ffffff' })` antes de `.ensureAlpha()` en las dos entradas. Si hace falta, normaliza las dimensiones de forma explícita; redimensionar cambia la comparación y debe formar parte de la política de pruebas que elijas.

## Navegadores

Con un bundler, usa `import { ssim } from 'ssim.js'`. Para un módulo nativo del navegador, sirve el archivo compilado `dist/index.mjs` en `/vendor/ssim/index.mjs` y usa la importación con URL explícita de abajo. No importes un nombre de paquete de npm sin ruta en un navegador si no tienes un bundler o un import map. Sirve estos archivos desde el mismo sitio que tu aplicación.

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

Los servidores de imágenes de otro origen deben permitir CORS; si no, la lectura de píxeles del canvas falla. La carga y la decodificación son asíncronas; la comparación es síncrona. Con imágenes grandes, ejecuta la comparación en un worker para que la interfaz siga respondiendo. Las diferencias de decodificador y de gestión del color pueden cambiar los píxeles de un entorno a otro, así que comparte imágenes de prueba ya decodificadas cuando compruebes la equivalencia numérica exacta.

Si prefieres un script normal, sirve localmente el archivo compilado `dist/ssim.web.js`. Su variable global es un objeto que contiene la función, en lugar de la importación con nombre de arriba:

```html
<script src="/vendor/ssim/ssim.web.js"></script>
<script>
  const compare = window.ssim.ssim
  // first and second must already be decoded RGBA objects.
  // compare(first, second, { ssim: 'gaussian' })
</script>
```

## Worker en el navegador

Guarda lo siguiente como `/compare-worker.mjs`, con el mismo bundle servido:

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

Después de cargar `first` y `second` con la función `readPixels` de arriba, ejecuta una comparación:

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

Este ejemplo usa a propósito la clonación estructurada sin lista de transferencia, así que los búferes de píxeles de quien llama siguen siendo utilizables. Transferir un ArrayBuffer lo separa del emisor; añade esa optimización solo cuando tu aplicación sea dueña de los búferes y pueda renunciar a ellos. La puesta en marcha del worker, la clonación y la decodificación consumen un tiempo que no entra en los tiempos de comparación de la biblioteca tras el calentamiento.
