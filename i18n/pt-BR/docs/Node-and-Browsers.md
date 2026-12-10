<!-- i18n source=812a95a7b513 -->

# Como carregar imagens no Node e nos navegadores

O SSIM.js compara pixels RGBA decodificados. A decodificação das imagens fica na sua aplicação. Estes exemplos não redimensionam as imagens. O Sharp normaliza a orientação EXIF; o Canvas usa a geometria natural decodificada pelo navegador. A escala opcional de comparação do próprio SSIM não faz parte do carregamento das imagens. O núcleo aceita RGBA decodificado; o ponto de entrada opcional para navegador acrescenta um carregamento prático sem nenhuma dependência em tempo de execução.

## API prática para navegador

```js
import { compareImages, loadImage } from 'ssim.js/browser'

const result = await compareImages('/first.png', '/second.png')
console.log(result.mssim)

// Decode once for repeated calls, benchmarks or worker messages.
const pixels = await loadImage(fileInput.files[0])
```

`loadImage` aceita URLs, objetos File/Blob e HTMLImageElements, preserva as dimensões naturais e libera as URLs de objeto temporárias mesmo quando a decodificação falha. O carregamento de imagens, a extração pelo Canvas e a política de CORS continuam sendo operações do navegador. Para benchmarks, carregue as duas imagens primeiro e depois cronometre só as chamadas à API `ssim` do núcleo. O [playground](../demo/README.md) segue esse protocolo em um worker.

## Node.js

Instale um decodificador à parte:

```sh
npm install ssim.js sharp
```

Salve como `compare.mjs` e depois execute `node compare.mjs first.png second.png`:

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

Este exemplo compara os canais RGB e ignora o alfa, como faz o algoritmo do núcleo. Para comparar a transparência renderizada, acrescente `.flatten({ background: '#ffffff' })` antes de `.ensureAlpha()` nas duas entradas. Normalize as dimensões explicitamente se precisar; redimensionar muda a comparação e deve fazer parte da política de testes que você escolher.

## Navegadores

Com um bundler, use `import { ssim } from 'ssim.js'`. Para um módulo nativo do navegador, sirva o `dist/index.mjs` gerado em `/vendor/ssim/index.mjs` e use o import com URL explícita abaixo. Não importe um nome de pacote npm puro em um navegador sem bundler ou import map. Sirva esses arquivos a partir do mesmo site da sua aplicação.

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

Servidores de imagens de outra origem precisam permitir CORS, ou a leitura de pixels do canvas falha. O carregamento e a decodificação são assíncronos; a comparação é síncrona. Para imagens grandes, execute a comparação em um worker para manter a interface responsiva. Diferenças de decodificador e de gerenciamento de cor podem mudar os pixels entre ambientes, então compartilhe casos de teste já decodificados ao verificar equivalência numérica exata.

Para usar um script comum, sirva localmente o `dist/ssim.web.js` gerado. A global dele é um objeto que contém a função, em vez do import nomeado acima:

```html
<script src="/vendor/ssim/ssim.web.js"></script>
<script>
  const compare = window.ssim.ssim
  // first and second must already be decoded RGBA objects.
  // compare(first, second, { ssim: 'gaussian' })
</script>
```

## Worker no navegador

Salve o código a seguir como `/compare-worker.mjs`, com o mesmo bundle servido:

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

Depois de carregar `first` e `second` com o `readPixels` acima, execute uma comparação:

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

Este exemplo usa de propósito a clonagem estruturada sem lista de transferência, então os buffers de pixels de quem chama continuam utilizáveis. Transferir um ArrayBuffer o desconecta de quem envia; acrescente essa otimização só quando a sua aplicação for dona dos buffers e puder abrir mão deles. A configuração do worker, a clonagem e a decodificação têm custos separados das medições de tempo da comparação aquecida da biblioteca.
