<!-- i18n source=e7a958bb10ff -->

# Como o SSIM.js é verificado

Toda versão passa pelas mesmas verificações. Cada uma abaixo diz com o que compara e como executá-la.

## Pontuações publicadas

`npm run validate:reference` pontua cada par de imagens para o qual os autores do SSIM publicaram resultados: 982 registros do LIVE e 185 imagens do IVC. As 1,167 pontuações do Gaussian precisam coincidir com os valores publicados com diferença de até 10<sup>−10</sup>. O máximo medido é 8.17 × 10<sup>−14</sup>. Os hashes dos arquivos de origem e a ordem das avaliações são verificados antes de qualquer imagem ser decodificada. [Fidelidade à referência](Reference-fidelity.md) traz o método e o relatório bruto.

## Fórmulas independentes

A suíte de testes unitários deriva os valores esperados sem usar a biblioteca:

- Uma imagem constante tem um termo de luminância de forma fechada. Ele é verificado com janelas pequenas e com janelas de 181, 182 e 256 pixels, em que somas grandes correm risco de overflow.
- Um tabuleiro de xadrez com contraste invertido tem uma pontuação negativa que pode ser derivada à mão. Ela é verificada em cada posição do mapa com janelas gaussianas pares e ímpares.
- Os momentos locais são recalculados diretamente para cada janela e comparados com as implementações separável e de somas acumuladas, com entradas fracionárias e imagens retangulares.
- A conversão compactada para escala de cinza é verificada para todas as 16,777,216 cores RGB.

`npm test` executa 89 testes. `npm run test:coverage` exige 100% de cobertura de linhas, ramos e funções do núcleo, medida pelo V8 nos arquivos compilados.

## Corpus de regressão do Weber

`npm run validate:corpus` compara as pontuações e os mapas completos do Weber com um build de referência fixado, em pares de imagens indexados, com diferença de até 10<sup>−12</sup>. A CI executa um conjunto estratificado de 269 pares. O workflow de release adiciona `--all-live` e executa todos os 1,201: 982 do LIVE, 195 do IVC e 24 pares de proporção de aspecto, 190,615,194 valores de mapa no total. As maiores diferenças medidas são 2.2 × 10<sup>−16</sup> em um valor do mapa e 1.8 × 10<sup>−14</sup> em uma pontuação média. O comando se recusa a gravar um relatório se o bundle compilado mudar durante a execução.

## Navegadores

`npm run test:browser` executa os builds ESM e de script no Chromium, no Firefox e no WebKit por meio do Playwright. As pontuações e os mapas completos precisam coincidir entre os motores com diferença de até 10<sup>−12</sup>. A mesma execução roda os exemplos de navegador, worker e carregador do guia como estão escritos. O WebKit é o motor do Safari, não o próprio Safari: `npm run test:safari` controla o Safari no macOS, e a CI o executa lá.

## O pacote publicado

`npm run test:package` empacota a biblioteca, instala o tarball em um projeto vazio e o importa como ESM, como CommonJS e por meio de um bundler. Ele também executa o início rápido do README como está escrito. A CI repete isso no Node 22, 24 e 26, e no Windows e no macOS.

## Relatórios

Os scripts que gravam números na documentação primeiro recalculam cada mediana e cada agregado a partir das amostras brutas, e param se o bundle, as entradas ou o harness mudaram desde a execução. Os testes alteram de propósito relatórios registrados, removendo amostras, mudando hashes e afrouxando tolerâncias, e exigem que cada relatório alterado seja rejeitado.

## O site

`npm run test:site` compila todas as páginas, verifica cada link, âncora e recurso local e depois controla o playground, o explorador, a tabela de precisão e a comparação de velocidade em um navegador.
`npm run test:demo` executa o worker de benchmark no bundle compilado.

## Executar tudo

```sh
npm ci
npm run lint
npm run build
npm run typecheck
npm test
npm run test:coverage
npm run test:package
npx playwright install --with-deps chromium firefox webkit
npm run test:browser
npm run test:site
```
