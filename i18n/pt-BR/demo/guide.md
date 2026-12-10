<!-- i18n source=29c8286bd5a8 -->

# Comece com duas imagens.

O SSIM.js compara a estrutura de imagens alinhadas. Use-o para medir a qualidade de compressão, inspecionar mudanças no processamento de imagens ou investigar diferenças entre capturas de tela.

<div class="callout">Novo no SSIM? <a href="./#explorer">Veja a introdução visual</a> e depois teste um exemplo ou as suas próprias imagens no <a href="./playground.html">playground</a>. Suas imagens ficam no seu navegador.</div>

**Já usa o SSIM.js?** Comece pelo [guia de atualização](docs/Migration.md), com exemplos de antes e depois e os passos de cada versão.

## Instale

```sh
npm install ssim.js
```

Node 22.14+ ou um navegador evergreen: as versões estáveis atual e anterior do Chrome, Edge, Firefox e Safari. O build é ES2022, e navegadores mais antigos não são testados. Sem dependências em tempo de execução. Inclui ESM, CommonJS e declarações TypeScript.

## Em um navegador

Com um bundler, compare URLs ou arquivos de imagem diretamente:

```js
import { compareImages } from 'ssim.js/browser'

const result = await compareImages('/before.png', '/after.png')
console.log(result.mssim)
```

`compareImages` aceita URLs, objetos `File`/`Blob` e `HTMLImageElement`s. As imagens precisam ter as mesmas dimensões. URLs de outra origem precisam de permissão CORS.

<details>
<summary>Sem um bundler</summary>

Sirva o diretório `dist` do pacote junto com o seu site:

```html
<script type="module">
  import { compareImages } from './dist/browser.mjs'
  const { mssim } = await compareImages('./before.png', './after.png')
  document.querySelector('#score').textContent = mssim
</script>
<p id="score"></p>
```

Use um servidor HTTP em vez de abrir o HTML como arquivo local.

</details>

## No Node.js

O núcleo trabalha com pixels. Para abrir arquivos, instale à parte um decodificador como o `sharp`:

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

Salve como `compare.mjs` e execute `node compare.mjs`. O código normaliza a orientação, mas não redimensiona, corta nem alinha as imagens.

<details>
<summary>Já tem os pixels? Use o núcleo diretamente.</summary>

```js
import { ssim } from 'ssim.js'

const image = {
  width: 16,
  height: 16,
  data: new Uint8ClampedArray(16 * 16 * 4).fill(255),
}
console.log(ssim(image, image).mssim) // 1
```

Passe `{ width, height, data }` com exatamente `width * height * 4` bytes. `Uint8Array`, `Uint8ClampedArray`, `Buffer` do Node e `ImageData` do navegador são aceitos. O canal alfa é ignorado: quando a transparência importa, componha as duas imagens sobre o mesmo fundo.

CommonJS: `const { ssim } = require('ssim.js')`.

</details>

## Leia o resultado

| Campo         | O que você recebe                                                                                                            |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `mssim`       | Similaridade estrutural média. Quanto maior, mais semelhante; entradas idênticas pontuam 1. Valores negativos são possíveis. |
| `performance` | Tempo da comparação em milissegundos, incluindo a preparação e sem contar a decodificação das imagens.                       |
| `ssim_map`    | O mapa de similaridade: pontuações locais, só quando você pede `{ map: true }`.                                              |

Uma pontuação **não é uma porcentagem** nem um limiar universal de aprovação. Calibre os limiares com exemplos da sua própria aplicação. Uma média alta pode esconder uma edição pequena; use o mapa de similaridade ou diferenças de pixel quando essas edições importarem.

## Encontre diferenças locais

```js
const { mssim, ssim_map } = ssim(before, after, { map: true })
// ssim_map: { width, height, data } — scores in row-major order
```

Por padrão, a seleção automática de escala dos autores roda antes da comparação. Use `{ map: true, downsample: false }` para janelas locais em resolução total. As janelas precisam caber dentro da imagem. As dimensões do mapa diferem das dimensões da entrada porque só as janelas completas recebem pontuação.

<details>
<summary>Qual algoritmo devo escolher?</summary>

Gaussian, o padrão, dá os números dos autores: ele reproduz as 1,167 pontuações publicadas por eles com diferença de até 8.17 × 10<sup>−14</sup>. Escolha-o quando uma pontuação precisa coincidir com resultados publicados, outras ferramentas ou limiares tirados de artigos.

Weber abre mão dessa coincidência em troca de tempo. Nos mesmos pares de imagens, ele leva 35% do tempo do Gaussian. As pontuações dele diferem das publicadas em 0.024 em média e em até 0.154, então os limiares não se transferem. Ele ordena a qualidade das imagens quase tão bem quanto o Gaussian no conjunto LIVE (Spearman 0.947 contra 0.948) e pior no IVC (0.849 contra 0.902).

| Algoritmo  | Escolha-o quando                                        | Selecione-o com                 |
| ---------- | ------------------------------------------------------- | ------------------------------- |
| `gaussian` | A pontuação precisa coincidir com resultados publicados | `ssim(a, b)`                    |
| `weber`    | O tempo por comparação importa mais que a coincidência  | `ssim(a, b, { ssim: 'weber' })` |

Veja [algoritmos](docs/Algorithms.md) para todos os números e como foram medidos. `mssim` significa SSIM médio; não é o algoritmo MS-SSIM, que é outro.

</details>

## Vá além

- [API e todas as opções](docs/Usage.md)
- [Workers no navegador, carregamento e TypeScript](docs/Node-and-Browsers.md)
- [Guia de atualização](docs/Migration.md)
- [Aplicações práticas e casos de falha](docs/Applications.md)
- [Perguntas frequentes](docs/FAQ.md)
- [Pesquisa: como os resultados são validados](research.md)

Veja o [registro de alterações](CHANGELOG.md) para saber o que mudou em cada versão da v5.
