<!-- i18n source=eac0d124d350 LIBRARY_SPEED=b8d36ff53610 -->

# Velocidade ao lado de outras bibliotecas SSIM

O SSIM.js é cronometrado contra as outras bibliotecas SSIM em JavaScript de uso amplo e contra as próprias versões anteriores. Todas as bibliotecas recebem os mesmos pixels decodificados e retornam a pontuação SSIM média sobre janelas de 11×11. A [página inicial](https://obartra.github.io/ssim/#speed-section) mostra esses números e repete a execução no seu navegador.

## Resultados

<!-- LIBRARY_SPEED:START -->

| Biblioteca                          | Tipo                          | Captura de tela de 1920×1080 | Foto de 1024×768 | Miniatura de 256×256 |
| ----------------------------------- | ----------------------------- | ---------------------------: | ---------------: | -------------------: |
| SSIM.js Weber                       | SSIM de caixa                 |                         18.2 |             5.97 |                 1.03 |
| SSIM.js Gaussian                    | SSIM gaussiano                |                         26.4 |             17.7 |                 4.58 |
| @blazediff/ssim Hitchhiker’s, média | SSIM por blocos               |                         67.5 |             22.0 |                 1.77 |
| image-ssim                          | SSIM por blocos               |                         92.9 |             13.9 |                0.938 |
| @blazediff/ssim Gaussian            | SSIM gaussiano                |                          135 |             48.6 |                 10.7 |
| ssim.js 4.0.1                       | Versões anteriores do SSIM.js |                          515 |              107 |                 21.9 |
| ssim.js 3.5.0                       | Versões anteriores do SSIM.js |                          540 |              105 |                 13.8 |

Mediana em milissegundos de uma comparação, da mais rápida para a mais lenta no primeiro par de imagens. Registrado em 2026-12-05 no Node 22.23.5 em Intel Xeon Processor @ 2.30GHz. Versões: ssim.js 5.0.1, @blazediff/ssim 2.0.0, image-ssim 0.2.0, ssim.js, versões anteriores 3.5.0 e 4.0.1.

<!-- LIBRARY_SPEED:END -->

[Relatório bruto](benchmarks/library-speed.json), com a pontuação de cada biblioteca em cada par de imagens, os hashes de entrada e o número de amostras.

## Quais bibliotecas

Uma biblioteca entra quando o npm registrou pelo menos 1,000 downloads dela em uma semana. Na semana de 28 de novembro a 4 de dezembro de 2026:

| Pacote          | Downloads semanais | Incluído               |
| --------------- | -----------------: | ---------------------- |
| image-ssim      |          7,728,846 | Sim                    |
| ssim.js         |          1,480,112 | Sim, com 3.5.0 e 4.0.1 |
| @blazediff/ssim |             51,553 | Sim, os dois modos     |
| @4bitlabs/ssim  |                 15 | Não                    |
| ssim-ts         |                 11 | Não                    |
| ssim-grey       |                  6 | Não                    |

Dois tipos de ferramenta ficam de fora, seja qual for o uso:

- Ferramentas de diferença de pixels, como o pixelmatch. Elas contam pixels alterados, que é outro trabalho, então os tempos delas não dizem nada sobre SSIM. O [estudo de aplicações](Applications.md) compara o que cada tipo de ferramenta detecta.
- Bindings nativos e builds em WebAssembly. São código compilado, com as próprias limitações de instalação e de plataforma. Esta página compara JavaScript com JavaScript.

## Como ler

As bibliotecas calculam três tipos de SSIM.

| Tipo            | Janelas                                                     | Linhas                                     |
| --------------- | ----------------------------------------------------------- | ------------------------------------------ |
| SSIM gaussiano  | Ponderadas, 11×11, a configuração que os autores publicaram | SSIM.js Gaussian, @blazediff/ssim Gaussian |
| SSIM de caixa   | Uniformes, em todas as posições                             | SSIM.js Weber                              |
| SSIM por blocos | Uniformes, sem sobreposição, por isso bem menos por imagem  | image-ssim, @blazediff/ssim Hitchhiker’s   |

- Cada linha é uma média SSIM sobre janelas de 11×11. As outras opções ficam nos padrões de cada biblioteca. Os dois algoritmos do SSIM.js e o @blazediff/ssim Gaussian reduzem uma imagem grande antes de pontuá-la, como recomendam os autores do SSIM. As bibliotecas por blocos pontuam a resolução completa em blocos.
- O modo Hitchhiker’s do @blazediff/ssim faz o pooling pela variação por padrão: ele retorna `1 - stddev/mean` das pontuações locais, que é outra estatística. Aqui ele roda com `covPooling: false`, a opção da própria biblioteca para uma média simples, para comparar igual com igual. Nas imagens dos autores, o pooling padrão dele acompanha as avaliações humanas melhor do que a média: 0.931 contra 0.928 no LIVE e 0.844 contra 0.808 no IVC. O [relatório de precisão](benchmarks/library-accuracy.json) registra as duas configurações.
- Um tempo menor não torna duas pontuações intercambiáveis. Janelas diferentes dão números diferentes. [Escolher um algoritmo](Algorithms.md) traz a troca medida entre Gaussian e Weber.
- O ssim.js 3.5.0 calcula o que hoje é o Weber e retorna as mesmas pontuações. O ssim.js 4.0.1 calcula um Gaussian anterior cujas pontuações diferem um pouco das atuais.

## Precisão

As mesmas bibliotecas, com as mesmas configurações, também pontuam os 1,167 pares de imagens para os quais os autores do SSIM publicaram resultados. `npm run benchmark:accuracy` registra a distância de cada uma até as pontuações publicadas e o quanto cada uma acompanha as avaliações humanas no LIVE e no IVC. A [página inicial](https://obartra.github.io/ssim/#accuracy) mostra a tabela, e o [relatório bruto](benchmarks/library-accuracy.json) guarda todos os números. [Fidelidade à referência](Reference-fidelity.md) explica por que o SSIM.js Gaussian coincide.

## Método

- Entrada: pixels RGBA decodificados já na memória, idênticos para todas as bibliotecas. Imports, decodificação de imagem e início do processo ficam fora do cronômetro.
- Três pares de imagens, construídos por aritmética para que o Node e todos os navegadores cronometrem os mesmos pixels: uma captura de tela de 1920×1080 com um controle alterado, uma imagem de 1024×768 parecida com uma foto com todos os pixels alterados e uma miniatura de 256×256 com todos os pixels alterados.
- Cada biblioteca roda em um processo novo a cada rodada, e a ordem muda entre as rodadas. As chamadas são aquecidas primeiro e depois amostradas em lotes de cerca de 8 ms. O número é a mediana de todas as amostras.
- Uma máquina e três pares de imagens não descrevem todos os dispositivos nem todas as cargas de trabalho. Rode na sua.

## Reproduzir

```sh
npm ci
npm run build
npm ci --prefix benchmarks/libraries
npm run benchmark:libraries
```

As bibliotecas estão fixadas em `benchmarks/libraries` e nunca vão no pacote do npm. Os pares de imagens estão em `demo/speed-fixtures.mjs` e os adaptadores em `demo/speed-adapters.mjs`. O site e este relatório compartilham os dois arquivos.
