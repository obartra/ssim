<!-- i18n source=29c8286bd5a8 -->

# Empieza con dos imágenes.

SSIM.js compara la estructura de imágenes alineadas. Úsalo para medir la calidad de la compresión, revisar cambios en el procesamiento de imágenes o investigar diferencias entre capturas de pantalla.

<div class="callout">¿Es tu primera vez con SSIM? <a href="./#explorer">Mira la introducción visual</a> y después prueba una muestra o tus propias imágenes en la <a href="./playground.html">zona de pruebas</a>. Tus imágenes no salen de tu navegador.</div>

**¿Ya usas SSIM.js?** Empieza por la [guía de actualización](docs/Migration.md), con ejemplos de antes y después y los pasos de cada versión.

## Instala

```sh
npm install ssim.js
```

Node 22.14+ o un navegador evergreen: las versiones estables actual y anterior de Chrome, Edge, Firefox y Safari. La compilación es ES2022 y los navegadores más antiguos no se prueban. Sin dependencias en tiempo de ejecución. Incluye ESM, CommonJS y declaraciones de TypeScript.

## En un navegador

Con un bundler, compara directamente URL o archivos de imagen:

```js
import { compareImages } from 'ssim.js/browser'

const result = await compareImages('/before.png', '/after.png')
console.log(result.mssim)
```

`compareImages` acepta URL, objetos `File`/`Blob` y elementos `HTMLImageElement`. Las imágenes deben tener las mismas dimensiones. Las URL de otro origen necesitan permiso CORS.

<details>
<summary>Sin bundler</summary>

Sirve el directorio `dist` del paquete junto con tu sitio:

```html
<script type="module">
  import { compareImages } from './dist/browser.mjs'
  const { mssim } = await compareImages('./before.png', './after.png')
  document.querySelector('#score').textContent = mssim
</script>
<p id="score"></p>
```

Usa un servidor HTTP en lugar de abrir el HTML como archivo local.

</details>

## En Node.js

El núcleo trabaja con píxeles. Para abrir archivos, instala aparte un decodificador como `sharp`:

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

Guárdalo como `compare.mjs` y ejecuta `node compare.mjs`. Este código normaliza la orientación, pero no redimensiona, recorta ni alinea las imágenes.

<details>
<summary>¿Ya tienes los píxeles? Usa el núcleo directamente.</summary>

```js
import { ssim } from 'ssim.js'

const image = {
  width: 16,
  height: 16,
  data: new Uint8ClampedArray(16 * 16 * 4).fill(255),
}
console.log(ssim(image, image).mssim) // 1
```

Pasa `{ width, height, data }` con exactamente `width * height * 4` bytes. Se admiten `Uint8Array`, `Uint8ClampedArray`, `Buffer` de Node e `ImageData` del navegador. El canal alfa se ignora: si la transparencia importa, compón las dos imágenes sobre el mismo fondo.

CommonJS: `const { ssim } = require('ssim.js')`.

</details>

## Lee el resultado

| Campo         | Qué obtienes                                                                                                           |
| ------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `mssim`       | Similitud estructural media. Un valor más alto indica más similitud; dos entradas idénticas dan 1. Puede ser negativa. |
| `performance` | Tiempo de comparación en milisegundos, con la preparación incluida y sin la decodificación de las imágenes.            |
| `ssim_map`    | El mapa de similitud: puntuaciones locales, solo cuando pides `{ map: true }`.                                         |

Una puntuación **no es un porcentaje** ni un umbral universal de aprobado o suspenso. Calibra los umbrales con ejemplos de tu propia aplicación. Una media alta puede ocultar una edición pequeña; usa el mapa de similitud o diferencias de píxeles cuando esas ediciones importen.

## Localiza diferencias locales

```js
const { mssim, ssim_map } = ssim(before, after, { map: true })
// ssim_map: { width, height, data } — scores in row-major order
```

De forma predeterminada, la selección automática de escala de los autores se ejecuta antes de la comparación. Usa `{ map: true, downsample: false }` para obtener ventanas locales a resolución completa. Las ventanas deben caber dentro de la imagen. Las dimensiones del mapa difieren de las de la entrada porque solo se puntúan ventanas completas.

<details>
<summary>¿Qué algoritmo elijo?</summary>

Gaussian, el predeterminado, da las cifras de los autores: reproduce sus 1,167 puntuaciones publicadas con un error máximo de 8.17 × 10<sup>−14</sup>. Elígelo cuando una puntuación tenga que coincidir con resultados publicados, con otras herramientas o con umbrales de artículos.

Weber renuncia a esa coincidencia a cambio de tiempo. Con los mismos pares de imágenes tarda el 35% del tiempo de Gaussian. Sus puntuaciones difieren de las publicadas en 0.024 de media y en hasta 0.154, así que los umbrales no son transferibles. Ordena la calidad de imagen casi igual que Gaussian en el conjunto de datos LIVE (Spearman 0.947 frente a 0.948) y peor en IVC (0.849 frente a 0.902).

| Algoritmo  | Elígelo cuando                                              | Selecciónalo con                |
| ---------- | ----------------------------------------------------------- | ------------------------------- |
| `gaussian` | La puntuación tenga que coincidir con resultados publicados | `ssim(a, b)`                    |
| `weber`    | El tiempo por comparación importe más que la coincidencia   | `ssim(a, b, { ssim: 'weber' })` |

Consulta [los algoritmos](docs/Algorithms.md) para ver todas las cifras y cómo se midieron. `mssim` significa SSIM medio; no es el algoritmo MS-SSIM, que es otro distinto.

</details>

## Sigue avanzando

- [API y todas las opciones](docs/Usage.md)
- [Workers en el navegador, carga de imágenes y TypeScript](docs/Node-and-Browsers.md)
- [Guía de actualización](docs/Migration.md)
- [Aplicaciones prácticas y casos de fallo](docs/Applications.md)
- [Preguntas frecuentes](docs/FAQ.md)
- [Investigación: cómo se validan los resultados](research.md)

Consulta el [registro de cambios](CHANGELOG.md) para ver qué cambió en cada versión v5.
