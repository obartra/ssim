<!-- i18n source=54a4358c3bf7 SPEED_SUMMARY=bdf437779ea5 -->

# Fiel ao artigo.<br>Verificado contra os dados.

O SSIM.js reproduz os resultados de SSIM gaussiano dos autores originais. É uma afirmação numérica que pode ser testada, e esta página a testa. O quanto o SSIM concorda com o julgamento das pessoas é outra questão, verificada aqui contra os conjuntos de dados publicados.

<div class="metric-grid">
<div><strong>1,167</strong><span>pontuações publicadas reproduzidas</span></div>
<div><strong>8.17 × 10<sup>−14</sup></strong><span>erro absoluto máximo de pontuação</span></div>
<div><strong>964</strong><span>imagens distorcidas com avaliações humanas</span></div>
</div>

## Ele dá a mesma resposta?

A comparação usa as pontuações LIVE e IVC publicadas pelos autores, não valores gerados pelo SSIM.js. As 1,167 comparações passam, com erro absoluto médio de **6.08 × 10<sup>−15</sup>**. É concordância até a precisão de ponto flutuante, não uma promessa de identidade bit a bit.

![Pontuações publicadas pelos autores em função das pontuações do SSIM.js; os pontos seguem a reta identidade](research-plots/fidelity.svg)

<details>
<summary>O que precisou coincidir?</summary>

O padrão usa janelas gaussianas de 11×11 (sigma 1.5), momentos populacionais, as constantes dos autores, média sobre as janelas válidas, arredondamento de luminância compatível com o MATLAB e seleção automática de escala.

Reproduzir só a fórmula do SSIM não basta. O alinhamento do kernel para janelas de tamanho par e o arredondamento da escala de cinza também precisam seguir o código dos autores, ou as pontuações se afastam das publicadas. A filtragem separável mantém todos os coeficientes gaussianos e reduz o cálculo; testes independentes de momentos centrados verificam as pontuações locais.

[Leia a investigação completa de fidelidade](docs/Reference-fidelity.md).

</details>

## Ele concorda com o que as pessoas veem?

Nesses dois conjuntos de dados, o SSIM.js reproduz as correlações de postos dos autores com avaliações humanas de qualidade. Uma correlação maior indica mais concordância ao ordenar a qualidade das imagens; ela não é uma porcentagem de previsões corretas.

| Conjunto de dados | Imagens distorcidas | Spearman dos autores | Spearman do SSIM.js | Kendall tau-b dos autores / do SSIM.js |
| ----------------- | ------------------: | -------------------: | ------------------: | -------------------------------------: |
| LIVE              |                 779 |             0.947904 |            0.947904 |                               0.796291 |
| IVC               |                 185 |             0.901820 |            0.901820 |                               0.722305 |

![SSIM em função das avaliações humanas de qualidade no LIVE e no IVC; cada ponto representa uma imagem distorcida](research-plots/opinion.svg)

As pontuações de opinião por diferença do LIVE têm o sinal invertido para que um valor maior indique melhor qualidade; as pontuações de opinião média do IVC já têm esse sentido. A análise de correlação exclui os 203 registros de imagens originais do LIVE.

<details>
<summary>O que estes resultados estabelecem e o que não estabelecem</summary>

São resultados descritivos sobre dados existentes, não um novo experimento subjetivo nem uma afirmação de que o SSIM prevê a preferência de qualquer pessoa. A análise não aplica nenhuma transformação logística ajustada e não afirma significância para diferenças pequenas entre métodos. Defeitos em capturas de tela, mudanças exatas de cor e edições pequenas precisam de uma avaliação própria.

[Análise completa de correlação](docs/Reference-fidelity.md#human-rating-correlation-is-a-separate-question) · [Coeficientes brutos e protocolo](docs/benchmarks/author-opinion.json) · [Estudos por aplicação](docs/Applications.md)

</details>

## Do que o Weber abre mão?

Weber é o algoritmo alternativo: janelas uniformes calculadas a partir de somas móveis. Nos mesmos 1,167 pares, ele leva 35% do tempo do Gaussian (mediana de 4.7 ms contra 13.0 ms por chamada). As pontuações dele ficam a 0.024 das publicadas em média e a 0.154 no máximo. A ordenação da qualidade das imagens fica a menos de 0.002 da do Gaussian no LIVE e fica atrás no IVC.

| Conjunto de dados | Imagens distorcidas | Spearman Gaussian | Spearman Weber | Kendall tau-b Gaussian | Kendall tau-b Weber |
| ----------------- | ------------------: | ----------------: | -------------: | ---------------------: | ------------------: |
| LIVE              |                 779 |             0.948 |          0.947 |                  0.796 |               0.795 |
| IVC               |                 185 |             0.902 |          0.849 |                  0.722 |               0.661 |

Por tipo de distorção no LIVE (Spearman):

| Distorção             | Imagens | Gaussian | Weber |
| --------------------- | ------: | -------: | ----: |
| JPEG 2000             |     169 |    0.961 | 0.960 |
| JPEG                  |     175 |    0.976 | 0.976 |
| Ruído branco          |     145 |    0.969 | 0.960 |
| Desfoque gaussiano    |     145 |    0.952 | 0.956 |
| Desvanecimento rápido |     145 |    0.956 | 0.954 |

Os tempos são medianas de chamadas que só calculam a pontuação, sobre pixels decodificados, medidas com o Node 22.23 em um Intel Xeon de 2.30 GHz. Os tempos absolutos dependem da máquina e do tamanho da imagem.

[Como escolher um algoritmo](docs/Algorithms.md) · [Relatório bruto](docs/benchmarks/algorithm-choice.json)

## Mais que uma única pontuação de referência

| Verificação                            | O que ela protege                                                                               |
| -------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Pontuações de referência publicadas    | O pipeline completo de decodificação, luminância, escala e SSIM.                                |
| Cálculos independentes de janela local | Pesos gaussianos, entradas fracionárias, janelas ímpares e pares e cada posição do mapa.        |
| Casos-limite analíticos                | Identidade, pontuações negativas e comportamento com constantes de estabilidade zero.           |
| Corpus Weber de 1,201 pares            | Mais de 190 milhões de valores locais do mapa, comparados com resultados de referência fixados. |
| Verificações do pacote e do navegador  | ESM, CommonJS, declarações, Chromium, Firefox, WebKit e o Safari de verdade.                    |

A versão passa em 89 testes com 100% de cobertura de linhas, ramos e funções do núcleo, além do corpus completo e das verificações de referência. A cobertura é uma proteção; não é uma prova de correção.

[Como o SSIM.js é verificado](docs/Validation.md) · [CI atual](https://github.com/obartra/ssim/actions)

## Qual é a velocidade?

O núcleo tem **3.92 KiB gzip**, sem dependências em tempo de execução. A velocidade depende do tamanho da imagem, do algoritmo e do dispositivo.

<!-- SPEED_SUMMARY:START -->

Gaussian é 2.3 a 5.1 vezes mais rápido que o SSIM gaussiano em JavaScript de uso amplo que vem logo atrás. Weber é 2.3 a 3.7 vezes mais rápido que o SSIM de qualquer tipo que vem logo atrás na captura de tela de 1920×1080 e na foto de 1024×768; na miniatura de 256×256, image-ssim fica à frente, com 0.94 ms contra 1.03 ms. Weber é 13 a 30 vezes mais rápido que o ssim.js 3.5.0 e devolve as mesmas pontuações.

<!-- SPEED_SUMMARY:END -->

A [comparação de velocidade](./#speed-section) mostra todas as bibliotecas em três pares de imagens e repete a execução no seu navegador. São chamadas aquecidas sobre imagens decodificadas que devolvem uma pontuação. As bibliotecas preparam as imagens de formas diferentes, então um tempo menor não torna duas pontuações intercambiáveis.

[Método, versões e números brutos](docs/Comparison.md)

## Reproduza as evidências

```sh
npm ci
npm run build
npm run validate:reference -- --output /tmp/author-reference.json
npm run validate:corpus -- --all-live --output /tmp/ssim-corpus.json
```

Os relatórios de referência registram os hashes das entradas, do código-fonte e do build, as opções e as pontuações por imagem. Um erro máximo de `1e-10` em relação às pontuações dos autores é obrigatório. A análise das avaliações humanas usa os dados de opinião publicados, com a ordem verificada e postos que levam empates em conta.

[Fontes de referência e instruções de reprodução](docs/Reference-fidelity.md#reproduce) · [Relatório bruto de pontuações](docs/benchmarks/author-reference-node24.json) · [Métodos dos benchmarks](docs/Comparison.md)

Baseado em [Wang et al., _Image Quality Assessment: From Error Visibility to Structural Similarity_ (2004)](https://ece.uwaterloo.ca/~z70wang/research/ssim/). Os créditos de conjuntos de dados, de algoritmos e de terceiros estão nas [licenças do repositório](https://github.com/obartra/ssim/tree/master/LICENSES).
