<!-- i18n source=552055363e7a REFERENCE_RESULTS=98ba0c6d970a REFERENCE_CONFORMANCE=a4acfbe7450e REFERENCE_OPINION=89d6b1efbc8a -->

# Fidelidade à referência dos autores do SSIM

O algoritmo padrão `gaussian` é o perfil da referência dos autores. Ele usa uma implementação gaussiana separável com as convenções de luminância e de subamostragem do MATLAB necessárias para reproduzir as pontuações publicadas pelos autores.

```js
import { ssim } from 'ssim.js'
const result = ssim(referenceRGBA, testRGBA, { ssim: 'gaussian' })
```

Isso seleciona uma janela gaussiana de 11×11 com sigma 1.5, momentos populacionais, K1=0.01, K2=0.03, L=255, pooling pela média das janelas válidas, luminância em byte arredondada compatível com o MATLAB e a seleção automática de escala dos autores. Opções explícitas podem substituir o perfil; essas substituições mudam qual referência ou configuração publicada se aplica. O canal alfa é ignorado; faça a composição das imagens transparentes antes de compará-las.

`ssim(a, b)` seleciona este perfil. `{ ssim: 'weber' }` seleciona o outro algoritmo; veja [Escolher um algoritmo](Algorithms.md).

## Duas convenções decidem a correspondência

Os autores publicam `ssim_index.m` (escala única) e `ssim.m` (seleção de escala sugerida). O `ssim.m` baixado deles e as pontuações do LIVE e do IVC são idênticos byte a byte às cópias incluídas neste repositório; os hashes ficam registrados no caso de teste exportado dos autores e no relatório. Os valores publicados são valores de referência independentes, não pontuações geradas por esta biblioteca.

Dois detalhes decidem se uma implementação os reproduz:

1. A origem de correlação do MATLAB para kernels pares é `floor((size(h)+1)/2)`, com indexação a partir de um. Na média 2×2 usada na subamostragem, a primeira amostra cobre as posições 0 e 1. Cobrir -1 e 0, refletindo -1 na borda, desloca a fase em um pixel. Isso pode mudar uma pontuação média em cerca de 0.047 no LIVE e 0.122 no IVC.
2. Os coeficientes de escala de cinza documentados do MATLAB se aplicam antes de o resultado ser arredondado para um byte. Arredondar os coeficientes para cinco casas decimais antes deixa discrepâncias menores.

A recriação em Octave do repositório, `generate/computed_ssim.mat`, difere dos valores publicados pelos mesmos motivos. Por isso, coincidir com uma recriação não é evidência de fidelidade às pontuações publicadas.

Fontes: [referência e pontuações publicadas dos autores](https://ece.uwaterloo.ca/~z70wang/research/ssim/), [artigo de 2004](https://ece.uwaterloo.ca/~z70wang/publications/ssim.html), [origem do imfilter no MATLAB](https://www.mathworks.com/help/images/ref/imfilter.html), [coeficientes do rgb2gray no MATLAB](https://www.mathworks.com/help/matlab/ref/rgb2gray.html).

## Por que a filtragem gaussiana separável preserva o algoritmo

Para a gaussiana isotrópica, o peso bidimensional normalizado se fatora como `w(x,y) = g(x) g(y)`. Aplicar filtros horizontal e vertical calcula, portanto, os mesmos cinco momentos ponderados que um filtro 2D direto: E[x], E[y], E[x²], E[y²] e E[xy]. Os dois usam a mesma equação SSIM populacional e a média aritmética das pontuações locais válidas. Isso muda a quantidade de cálculo, não os pesos gaussianos. A ordem da soma em ponto flutuante pode mudar os últimos bits; a identidade bit a bit não é prometida. Tamanhos gaussianos pares explícitos usam o kernel direto, então a geometria pedida é mantida.

Testes independentes com momentos centrados verificam todas as posições do mapa local com entradas fracionárias e janelas ímpares e pares. As verificações com imagens publicadas testam o pipeline RGBA completo. O perfil também preserva o tratamento por partes da referência para constantes de estabilidade iguais a zero.

## Reprodução das pontuações publicadas

<!-- REFERENCE_RESULTS:START -->

Todas as **1,167 comparações com pontuações publicadas** passam. O perfil Gaussian tem erro absoluto máximo de pontuação média de **8.17e-14** e erro absoluto médio de **6.08e-15**. Isso é reprodução numérica com precisão de ponto flutuante, não igualdade bit a bit.

| Perfil público          | Erro absoluto médio | Erro absoluto máximo |
| ----------------------- | ------------------: | -------------------: |
| SSIM.js Gaussian        |            6.08e-15 |             8.17e-14 |
| SSIM.js Weber           |              0.0240 |                0.154 |
| BlazeDiff JS Gaussian   |             0.00348 |                0.121 |
| BlazeDiff Rust Gaussian |             0.00348 |                0.121 |
| image-ssim              |              0.0614 |                0.306 |
| BlazeDiff CoV padrão    |              0.0691 |                0.933 |

![Erro de pontuação em relação à referência publicada dos autores](assets/reference-fidelity.svg)

<!-- REFERENCE_RESULTS:END -->

O índice do LIVE tem 982 registros, incluindo 203 registros de imagens originais. As correlações subjetivas excluem esses originais e usam todas as 779 imagens distorcidas. O IVC tem 185 imagens distorcidas; a ordem delas vem da Sheet2 do MOS.xls original, conferida com cada valor MOS fornecido na precisão registrada. Nenhuma pontuação foi reordenada por comparação com um resultado SSIM calculado.

O [relatório bruto de precisão](benchmarks/author-reference-node24.json) registra os hashes das entradas codificadas e decodificadas, as opções do perfil, os hashes das fontes e as saídas por imagem. As outras bibliotecas usam os pipelines públicos delas sobre os mesmos bytes RGBA decodificados; as configurações ficam registradas nos adaptadores com impressão digital. Escala de cinza, seleção de escala, passo, pesos e pooling diferentes podem explicar um desvio em relação à pontuação de referência; isso por si só não prova que uma biblioteca concorrente tem um bug.

## Verificações analíticas revelam contratos de pooling diferentes

Sondas RGBA opacas em escala de cinza isolam o comportamento do pooling da cor, do canal alfa e da decodificação de imagem. Uma mudança constante de luminância tem uma média SSIM de forma fechada de aproximadamente 0.801893; um tabuleiro de xadrez com contraste invertido tem média SSIM negativa.

<!-- REFERENCE_CONFORMANCE:START -->

| Caso analítico            | Gaussian dos autores | BlazeDiff CoV padrão | Mesma API esparsa, pooling pela média |
| ------------------------- | -------------------: | -------------------: | ------------------------------------: |
| identity                  |             1.000000 |             1.000000 |                              1.000000 |
| constant-luminance-change |             0.801893 |             1.000000 |                              0.801893 |
| contrast-reversal         |            -0.996406 |             1.000000 |                             -0.996270 |

<!-- REFERENCE_CONFORMANCE:END -->

No BlazeDiff 2.0.0 fixado, o pooling CoV padrão descreve a dispersão das pontuações locais em vez da média aritmética delas. Por isso ele pode retornar 1 para essas entradas que não são idênticas. Configurar a mesma API esparsa pública com `{ hitchhikers: { covPooling: false } }` restaura o pooling pela média; as pequenas diferenças restantes vêm dos pesos, do passo e da precisão. Esse é um motivo concreto para distinguir contratos de pooling, em vez de chamar todo resultado de pontuação SSIM equivalente à referência ou declarar a biblioteca inteira incorreta.

A suíte de regressão também verifica analiticamente o resultado negativo exato do tabuleiro de xadrez em cada posição do mapa, com janelas de 2×2 e 11×11. As pontuações não são limitadas a um intervalo, e nenhum rótulo inventado de opinião humana é introduzido. [Todas as sondas analíticas](benchmarks/analytical-conformance-node24.json).

## A correlação com avaliações humanas é outra questão

<!-- REFERENCE_OPINION:START -->

O perfil Gaussian reproduz os dois resultados publicados de correlação de postos, incluindo os coeficientes subjacentes com precisão completa:

| Perfil                  | Spearman no LIVE | Kendall tau-b no LIVE | Spearman no IVC | Kendall tau-b no IVC |
| ----------------------- | ---------------: | --------------------: | --------------: | -------------------: |
| Publicado pelos autores |         0.947904 |              0.796291 |        0.901820 |             0.722305 |
| SSIM.js Gaussian        |         0.947904 |              0.796291 |        0.901820 |             0.722305 |
| SSIM.js Weber           |         0.946737 |              0.794720 |        0.848942 |             0.660770 |

[Análise completa, incluindo as correlações das bibliotecas concorrentes](benchmarks/author-opinion.json).

<!-- REFERENCE_OPINION:END -->

O DMOS do LIVE é negado para que valores maiores indiquem qualidade melhor; o MOS do IVC já tem essa direção. Spearman e Kendall tau-b medem a concordância de ordenação. Não há transformação logística ajustada, novo experimento subjetivo nem afirmação de significância de que uma correlação próxima seja melhor que outra. Uma variante pode ter boa correlação com avaliações humanas e ainda assim diferir do algoritmo numérico dos autores.

## Precisão e velocidade são afirmações separadas

A precisão é medida no LIVE e no IVC, acima. A velocidade é medida em pares de imagens separados, contra as outras bibliotecas SSIM em JavaScript: veja [Velocidade ao lado de outras bibliotecas SSIM](Comparison.md).

Uma afirmação sustentável nomeia a referência, as entradas, as configurações, a tolerância, as bibliotecas testadas e a carga de trabalho. Os momentos uniformes e quantizados do Weber são uma alternativa explícita, não um substituto para a configuração gaussiana do artigo. Veja [Escolher um algoritmo](Algorithms.md).

## Reproduzir

```sh
npm ci
npm run build
npm ci --prefix benchmarks/competitors
npm run validate:reference -- --competitors --output /tmp/author-reference.json
npm run validate:conformance -- --output /tmp/analytical.json

python -m venv /tmp/ssim-reference
/tmp/ssim-reference/bin/pip install -r generate/reference-requirements.txt
/tmp/ssim-reference/bin/python scripts/analyze-reference.py --input /tmp/author-reference.json --output /tmp/opinion.json
```

Os testes e a validação leem o JSON de pontuações dos autores incluído no repositório, sem Python. O comando opcional `scripts/export-reference.py --output /tmp/author-scores.json` extrai os valores MAT sem modificação, verifica os hashes das fontes e a ordem do XLS e não grava casos de teste de forma implícita. O comando de validação completo impõe um erro máximo de 1e-10 em relação às pontuações dos autores. Os relatórios recusam bundles que mudam.

A geração do relatório recalcula de forma independente os erros agregados e rejeita mudanças nos scripts de origem, nos locks de dependências, nos scripts ou requisitos da análise subjetiva e nas configurações canônicas do perfil. Afirmações publicadas não podem depender só dos campos de resumo declarados em um relatório.
