<!-- i18n source=a8c169729bc3 -->

# Como escolher um algoritmo

O SSIM.js tem dois algoritmos. O Gaussian dá os números dos autores. O Weber abre mão dessa coincidência em troca de tempo. Esta página põe números nessa troca.

|                                                                   | `gaussian` (padrão)                                                                                | `weber`                                                                  |
| ----------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| Escolha-o quando                                                  | A pontuação precisa coincidir com resultados publicados, outras ferramentas ou limiares de artigos | O tempo por comparação importa mais que coincidir com valores publicados |
| Distância das 1,167 pontuações publicadas pelos autores           | Média de 6.08 × 10<sup>−15</sup>, no máximo 8.17 × 10<sup>−14</sup>                                | Média de 0.024, no máximo 0.154                                          |
| Concordância de postos com avaliações humanas, LIVE (779 imagens) | Spearman 0.948                                                                                     | Spearman 0.947                                                           |
| Concordância de postos com avaliações humanas, IVC (185 imagens)  | Spearman 0.902                                                                                     | Spearman 0.849                                                           |
| Tempo mediano por chamada nesses pares                            | 13.0 ms                                                                                            | 4.7 ms, 35% do Gaussian                                                  |
| Janela local                                                      | Gaussiana de 11×11, sigma 1.5                                                                      | Caixa uniforme de 11×11                                                  |

Selecione o Weber com `ssim(a, b, { ssim: 'weber' })`. As duas pontuações não são intercambiáveis: um limiar ajustado em uma não vale para a outra.

## O que os números significam

**A distância das pontuações publicadas** é a diferença absoluta entre a pontuação de cada algoritmo e a pontuação que os autores publicaram para o mesmo par de imagens, nos resultados LIVE e IVC deles. O Gaussian concorda até a precisão de ponto flutuante. O Weber é outra configuração da métrica, então a distância dele é uma propriedade do algoritmo, não um erro.

**A concordância de postos** é a correlação de Spearman entre as pontuações de um algoritmo e as avaliações de qualidade que as pessoas deram às mesmas imagens distorcidas. Um valor maior indica que o algoritmo ordena as imagens mais como as pessoas ordenam. Não é uma porcentagem de previsões corretas. No LIVE, os dois algoritmos ficam a menos de 0.002 um do outro. No IVC, o Weber fica 0.053 abaixo.

**O tempo** é a mediana de chamadas que só calculam a pontuação, sobre pixels decodificados, medida com o Node 22.23 em um Intel Xeon de 2.30 GHz. Os tempos absolutos dependem da máquina e do tamanho da imagem, então o número a guardar é a razão entre eles. Execute o benchmark no [playground](../demo/README.md) para medir os dois no seu próprio dispositivo.

Concordância de postos por tipo de distorção no LIVE (Spearman):

| Distorção             | Imagens | Gaussian | Weber |
| --------------------- | ------: | -------: | ----: |
| JPEG 2000             |     169 |    0.961 | 0.960 |
| JPEG                  |     175 |    0.976 | 0.976 |
| Ruído branco          |     145 |    0.969 | 0.960 |
| Desfoque gaussiano    |     145 |    0.952 | 0.956 |
| Desvanecimento rápido |     145 |    0.956 | 0.954 |

[Relatório bruto](benchmarks/algorithm-choice.json). Reproduza-o com `npm run benchmark:algorithms`.

## Como cada um calcula

O Gaussian usa janelas gaussianas densas de 11×11 com sigma 1.5, luminância do MATLAB, a seleção de escala dos autores e pooling pela média. Ele filtra de forma separável e simétrica para janelas ímpares, e diretamente para janelas pares explícitas. Todos os coeficientes gaussianos são mantidos. Testes independentes de momentos centrados cobrem todas as posições do mapa local. Veja [Fidelidade à referência](Reference-fidelity.md).

O Weber usa janelas uniformes calculadas a partir de somas móveis, luminância inteira, a sua própria origem de subamostragem e momentos locais quantizados em 1/1024. Somas largas impedem que janelas grandes estourem. A subamostragem automática converte os pixels em luminância antes de tirar a média, e o Weber arredonda as amostras mantidas para inteiros. O canal alfa é ignorado. Veja em [Uso](Usage.md) os controles de pré-processamento e a geometria das janelas.

Os dois devolvem uma pontuação por padrão e um mapa de similaridade com `{ map: true }`.

## Verificação

A verificação de lançamento confere as 1,167 pontuações dos autores para o Gaussian. Ela compara o Weber com resultados de referência fixados em 1,201 pares de imagens, nas duas configurações de escala de cinza e em cada valor do mapa local. No Gaussian, regiões com constantes zero seguem a regra por partes dos autores. O Weber pode devolver pontuações indefinidas para entradas degeneradas.
