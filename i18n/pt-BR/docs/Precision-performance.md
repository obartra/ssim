<!-- i18n source=1d50923b9340 -->

# Exploração de precisão e desempenho

Registrado em 2026-11-29T21:27:51.870Z. Este é um estudo de pesquisa congelado, medido contra a linha de base de mapa completo do commit `804eb56` (bundle `ed1d0fa3`). O estudo completo fica preservado no branch local `research/precision-study`. Uma mudança posterior torna os mapas públicos opcionais; estes tempos continuam restritos à linha de base de mapa completo registrada.

Nesta máquina, a configuração exata com mapa de números comuns que obteve o melhor resultado medido é **wasm-indexed64** (1.00–2.28× nos sete casos de teste). Essa classificação usa a média geométrica dos ganhos de velocidade por caso de teste e não é uma garantia universal de desempenho. Mapas tipados próprios, saída só com a pontuação e referências fixas são contratos separados, descritos abaixo. Todas as variantes exatas mantêm a precisão atual em relação aos valores publicados pelos autores; os ganhos demonstrados com resultados exatos não exigem aproximações.

## O que foi testado

25 configurações em sete casos de teste de comparação já existentes, com 3 processos Node isolados por configuração e ordem de processos rotativa. Cada processo faz oito aquecimentos e doze amostras agrupadas por caso de teste; as medianas combinam todas as 36 amostras. Os hashes das entradas, as amostras brutas, os tempos de preparação e da primeira chamada e as impressões digitais do código-fonte ficam guardados nos [dados de tempo](../benchmarks/precision/results/timing.json). Entram na medição as verificações de entrada e de opções do perfil fixo, a preparação, a filtragem, o pooling e a saída própria. Ficam de fora as importações, a decodificação das entradas e a leitura de arquivos. As linhas com referência em cache e com entradas residentes fazem menos trabalho por chamada por decisão explícita de design da API; elas não substituem diretamente comparações avulsas.

A exatidão usa todos os 1167 registros LIVE/IVC publicados pelos autores, mais 20 pares sintéticos planos, quase planos, de impulso e de inversão de contraste e 7 pares do benchmark, incluindo escala por fator 3, com verificação dos mapas completos e da mutação das entradas. O padrão atual em JavaScript, congelado, serve de oráculo para os mapas; os valores publicados independentes servem de oráculo para a pontuação média. As 16,777,216 combinações de bytes RGB também foram verificadas separadamente quanto à concordância exata da LUT e do arredondamento. Consulte os [dados de exatidão](../benchmarks/precision/results/accuracy.json) e as flags de compilação registradas.

Estes são protótipos com padrões fixos: janela gaussiana de 11 pixels, sigma 1.5, constantes padrão, cinza do MATLAB e escala de Wang. Eles não implementam o contrato público completo de opções e erros. Qualquer integração pública precisa tratar o fallback e as opções personalizadas, além de mais verificações de compatibilidade.

## Impacto e precisão

Velocidade acima de 1× significa mais rapidez. Os limites abaixo são máximos observados nos dados avaliados, não garantias universais de erro.

| Experimento           | Velocidade em regime aquecido vs. linha de base de mapa completo do estudo | Maior desvio da média | Maior desvio do mapa local | Saída / carga de trabalho           |
| --------------------- | -------------------------------------------------------------------------: | --------------------: | -------------------------: | ----------------------------------- |
| baseline              |                                                                 1.00–1.00× |                     0 |                          0 | mapa numérico novo                  |
| fused-prepare         |                                                                 0.79–1.03× |                     0 |                          0 | mapa numérico novo                  |
| unrolled11            |                                                                 0.88–1.10× |                     0 |                          0 | mapa numérico novo                  |
| combined              |                                                                 0.83–1.15× |                     0 |                          0 | mapa numérico novo                  |
| workspace             |                                                                 0.85–1.17× |                     0 |                          0 | mapa numérico novo                  |
| score-only            |                                                                 0.88–1.15× |                     0 |                          — | só a pontuação                      |
| typed-map             |                                                                 0.89–1.18× |                     0 |                          0 | mapa Float64 novo                   |
| mixed-rows            |                                                                 0.88–1.10× |               1.02e-5 |                    9.43e-5 | mapa numérico novo                  |
| mixed-inputs          |                                                                 0.88–1.16× |              4.30e-10 |                    1.06e-7 | mapa numérico novo                  |
| mixed-both            |                                                                 0.88–1.14× |               1.02e-5 |                    9.43e-5 | mapa numérico novo                  |
| truncated9            |                                                                 0.92–1.39× |               2.47e-2 |                    3.54e-1 | mapa numérico novo                  |
| cached-reference      |                                                                 1.51–2.15× |                     0 |                          0 | referência fixa, mapa novo          |
| cached-score          |                                                                 1.58–2.37× |                     0 |                          — | referência fixa, só a pontuação     |
| wasm-scalar64         |                                                                 0.85–1.24× |                     0 |                          0 | mapa numérico novo                  |
| wasm-simd64           |                                                                 0.90–1.52× |                     0 |                          0 | mapa numérico novo                  |
| wasm-indexed64        |                                                                 1.00–2.28× |                     0 |                          0 | mapa numérico novo                  |
| wasm-score64          |                                                                 1.06–2.58× |                     0 |                          — | só a pontuação                      |
| wasm-typed64          |                                                                 1.03–2.37× |                     0 |                          0 | mapa Float64 novo                   |
| wasm-resident64       |                                                                 0.97–1.55× |                     0 |                          0 | entradas WASM residentes, mapa novo |
| wasm-simd32           |                                                                 0.92–1.68× |               1.97e-5 |                    5.43e-4 | mapa numérico novo                  |
| wasm-score32          |                                                                 1.10–3.51× |               1.97e-5 |                          — | só a pontuação                      |
| wasm-cached64         |                                                                 1.67–2.28× |                     0 |                          0 | referência fixa, mapa numérico novo |
| wasm-cached-indexed64 |                                                                 1.95–3.59× |                     0 |                          0 | referência fixa, mapa numérico novo |
| wasm-cached-typed64   |                                                                 1.99–3.58× |                     0 |                          0 | referência fixa, mapa Float64 novo  |
| wasm-cached-score64   |                                                                 1.99–4.11× |                     0 |                          — | referência fixa, só a pontuação     |

Todas as configurações exatas (baseline, fused-prepare, unrolled11, combined, workspace, score-only, typed-map, cached-reference, cached-score, wasm-scalar64, wasm-simd64, wasm-indexed64, wasm-score64, wasm-typed64, wasm-resident64, wasm-cached64, wasm-cached-indexed64, wasm-cached-typed64, wasm-cached-score64) produziram pontuações médias idênticas bit a bit e todos os valores de mapa disponíveis idênticos nos pares avaliados. O erro máximo delas em relação aos valores publicados pelos autores é 8.17e-14, herdado da implementação atual. As linhas só com a pontuação não podem demonstrar igualdade de mapas, porque não retornam um mapa.

Os dados separam várias escolhas numéricas: mixed-inputs guarda as amostras fracionárias subamostradas como Float32; mixed-rows arredonda as linhas horizontais de momentos; mixed-both faz as duas coisas. SIMD32 usa Float32 nas amostras preparadas, nos pesos, nos momentos e na aritmética local, com acumulação da média em Float64. Truncated9 renormaliza nove coeficientes e mantém os centros das janelas de 11 e a geometria de saída originais, então suas diferenças refletem a mudança de suporte, não posições de saída extras.

## Tempos absolutos em regime aquecido

| Experimento           | Ruído 256×256 | Interface 1024×768 | Interface 1080p |
| --------------------- | ------------: | -----------------: | --------------: |
| baseline              |       4.57 ms |           12.33 ms |        25.61 ms |
| fused-prepare         |       4.44 ms |           14.10 ms |        29.16 ms |
| unrolled11            |       4.57 ms |           13.03 ms |        25.77 ms |
| combined              |       4.43 ms |           14.81 ms |        28.87 ms |
| workspace             |       4.28 ms |           13.80 ms |        30.11 ms |
| score-only            |       4.31 ms |           13.92 ms |        29.19 ms |
| typed-map             |       4.28 ms |           13.58 ms |        28.68 ms |
| mixed-rows            |       4.28 ms |           13.98 ms |        29.02 ms |
| mixed-inputs          |       4.46 ms |           13.98 ms |        29.16 ms |
| mixed-both            |       4.30 ms |           13.99 ms |        28.68 ms |
| truncated9            |       3.30 ms |           12.57 ms |        27.97 ms |
| cached-reference      |       2.42 ms |            7.35 ms |        14.95 ms |
| cached-score          |       2.12 ms |            6.95 ms |        13.96 ms |
| wasm-scalar64         |       4.46 ms |           13.22 ms |        30.10 ms |
| wasm-simd64           |       3.47 ms |           11.96 ms |        28.31 ms |
| wasm-indexed64        |       2.13 ms |           10.03 ms |        25.61 ms |
| wasm-score64          |       1.77 ms |            9.76 ms |        24.23 ms |
| wasm-typed64          |       1.92 ms |            9.62 ms |        24.75 ms |
| wasm-resident64       |       3.52 ms |           11.69 ms |        26.53 ms |
| wasm-simd32           |       3.00 ms |           11.49 ms |        27.81 ms |
| wasm-score32          |       1.30 ms |            8.83 ms |        23.19 ms |
| wasm-cached64         |       2.71 ms |            7.09 ms |        15.36 ms |
| wasm-cached-indexed64 |       1.40 ms |            5.52 ms |        13.14 ms |
| wasm-cached-typed64   |       1.28 ms |            5.17 ms |        12.84 ms |
| wasm-cached-score64   |       1.11 ms |            5.08 ms |        12.89 ms |

![Alternativas medidas com resultados exatos e contratos diferentes de posse e reutilização](assets/precision-speed.svg)

A linha de base é medida de novo neste experimento; não divida tempos de estudos anteriores para afirmar ganhos de antes e depois. A carga compartilhada da máquina, o GC e o comportamento do JIT afetam os resultados.

## Como as mudanças se combinam

```mermaid
flowchart TD
  A[Author-reference Gaussian] --> B[Fused preparation and reusable workspace]
  B --> C[Float64 SIMD]
  C --> D[Indexed number-array map]
  C --> E[Owned Float64 map]
  C --> F[Score only]
  C --> G[Cache reference pixels and two moments]
  G --> H[Indexed number-array map]
  G --> I[Owned Float64 map]
  G --> J[Score only]
```

- **combined** = preparação MATLAB/caixa fundida + filtragem de 11 coeficientes desenrolada estaticamente + acumulação da média durante a criação do mapa.
- **workspace** acrescenta buffers reutilizáveis para a imagem preparada e para os momentos, e ainda retorna um array de números novo. **typed-map** acrescenta um Float64Array novo e próprio; **score-only** omite o mapa retornado. A reutilização de buffers nunca permite sobrescrever um resultado já retornado.
- **cached-reference** também guarda as amostras preparadas e imutáveis da referência e seus dois momentos filtrados. Cada comparação ainda prepara a nova imagem e recalcula seus três momentos que mudam. **cached-score** combina isso com a saída só da pontuação. A preparação da referência e o armazenamento do cache são informados separadamente.
- **wasm-simd64** combina uma instância persistente, memória linear reutilizável, preparação fundida e SIMD Float64 explícito de duas faixas. As duas cópias RGBA e a conversão para um array de números JavaScript próprio entram na medição. **wasm-typed64** copia para um Float64Array próprio; **wasm-score64** retorna só o escalar.
- **wasm-indexed64** mantém a saída comum em array de números, mas usa leitura indexada em vez da conversão com Array.from baseada em iterador. **wasm-cached-indexed64** acrescenta o cache da referência. Essa mudança no adaptador preserva o cálculo matemático e o tipo de saída.
- **wasm-cached64**, **wasm-cached-typed64** e **wasm-cached-score64** acrescentam o cache da referência preparada e dos dois momentos à implementação real em SIMD Float64. Os ganhos combinados são medidos diretamente; não multiplique os fatores de ganho individuais.
- **wasm-resident64** elimina as cópias RGBA repetidas para buffers de entrada já residentes e inalterados. É um diagnóstico para um contrato de entrada diferente, não para a API comum com buffers do chamador.

O JS com cache usa aproximadamente um plano Float64 preparado da referência mais dois planos Float64 filtrados, além do espaço de trabalho temporário. A memória do WASM guarda cópias das entradas, amostras preparadas, área de rascunho, caches opcionais e a saída, cresce em páginas e permanece no seu pico de uso. Isso troca pressão de alocação e de GC por memória retida. Concorrência assíncrona e referências que mudam exigem contextos independentes ou invalidação explícita.

## Quando só a pontuação final importa

A direção preferida pelo usuário é priorizar a pontuação média e tornar opcional a saída auxiliar. Os caminhos exatos só com a pontuação avaliam as mesmas janelas locais e fazem o pooling na mesma ordem; eles não amostram menos janelas nem aproximam o SSIM. Omitir o mapa evita alocar, escrever e copiar a saída dele. O protótipo ainda precisa de buffers de rascunho para os momentos para calcular a pontuação.

| Configuração só com a pontuação | Ruído 256×256 | Interface 1080p | Maior desvio da média |
| ------------------------------- | ------------: | --------------: | --------------------: |
| score-only                      |       4.31 ms |        29.19 ms |                     0 |
| cached-score                    |       2.12 ms |        13.96 ms |                     0 |
| wasm-score64                    |       1.77 ms |        24.23 ms |                     0 |
| wasm-cached-score64             |       1.11 ms |        12.89 ms |                     0 |
| wasm-score32                    |       1.30 ms |        23.19 ms |               1.97e-5 |

Manter o objeto de resultado conhecido com `mssim` e tornar `ssim_map` opcional pode preservar quem consome a pontuação. Mudar o invólucro do resultado escalar ou remover um campo pequeno de tempo dificilmente traz os ganhos associados a remover um mapa grande. A geração do mapa deve continuar disponível para diagnóstico e para a validação interna de mapa completo. O protótipo JavaScript só com a pontuação também combina um preparador e um filtro diferentes e regride em alguns casos de teste; seus números não isolam o custo de apenas descartar o mapa. As linhas SIMD pareadas de mapa completo e só com a pontuação mostram o compromisso real da implementação combinada. Esta pesquisa não muda nenhuma API pública nem nenhum padrão.

## Inicialização e tamanho

| Configuração WASM | Bytes brutos | Bytes com gzip | Mediana da preparação do primeiro caso de teste | Mediana da primeira chamada |
| ----------------- | -----------: | -------------: | ----------------------------------------------: | --------------------------: |
| wasm-scalar64     |         5113 |           2154 |                                         1.22 ms |                     1.31 ms |
| wasm-simd64       |         5683 |           2672 |                                         1.27 ms |                     1.32 ms |
| wasm-simd32       |         9448 |           4071 |                                         1.64 ms |                     1.60 ms |
| wasm-cached64     |        11788 |           5447 |                                         2.12 ms |                     4.53 ms |

A compilação e a instanciação do WASM e a preparação do cache ficam fora dos tempos em regime aquecido e são registradas separadamente. A primeira chamada inclui o crescimento inicial da área de rascunho e da memória. O download dos arquivos de entrada e a transferência pela rede não são medidos. Poucas comparações avulsas e pequenas podem não amortizar esses custos. O compilador é o Clang 19.1.7, sem fast-math e com a contração de ponto flutuante desativada; a vetorização escalar está desativada no controle escalar. Os protótipos WASM opcionais não fazem parte do pacote npm para consumidores.

## Verificações e tempos nos navegadores

| Motor                 | Experimento           | Faixa de velocidade vs. linha de base do motor | Maior desvio do mapa sintético |
| --------------------- | --------------------- | ---------------------------------------------: | -----------------------------: |
| chromium 159.0.8154.6 | workspace             |                                     0.98–1.01× |                              0 |
| chromium 159.0.8154.6 | typed-map             |                                     0.92–0.99× |                              0 |
| chromium 159.0.8154.6 | cached-reference      |                                     1.54–1.73× |                              0 |
| chromium 159.0.8154.6 | wasm-simd64           |                                     1.46–1.58× |                              0 |
| chromium 159.0.8154.6 | wasm-indexed64        |                                     1.87–2.30× |                              0 |
| chromium 159.0.8154.6 | wasm-typed64          |                                     1.97–2.25× |                              0 |
| chromium 159.0.8154.6 | wasm-score64          |                                     2.05–2.42× |                              0 |
| chromium 159.0.8154.6 | wasm-cached-typed64   |                                     3.39–3.45× |                              0 |
| chromium 159.0.8154.6 | wasm-cached-indexed64 |                                     3.50–3.69× |                              0 |
| chromium 159.0.8154.6 | wasm-cached-score64   |                                     3.75–4.04× |                              0 |
| firefox 159.0         | workspace             |                                     1.00–1.33× |                              0 |
| firefox 159.0         | typed-map             |                                     1.14–1.50× |                              0 |
| firefox 159.0         | cached-reference      |                                     1.60–2.00× |                              0 |
| firefox 159.0         | wasm-simd64           |                                     1.78–2.00× |                              0 |
| firefox 159.0         | wasm-indexed64        |                                     1.81–2.48× |                              0 |
| firefox 159.0         | wasm-typed64          |                                     2.67–3.00× |                              0 |
| firefox 159.0         | wasm-score64          |                                     2.67–3.43× |                              0 |
| firefox 159.0         | wasm-cached-typed64   |                                     3.84–4.57× |                              0 |
| firefox 159.0         | wasm-cached-indexed64 |                                     4.00–4.80× |                              0 |
| firefox 159.0         | wasm-cached-score64   |                                     4.57–5.65× |                              0 |
| webkit 27.2           | workspace             |                                     1.50–2.10× |                              0 |
| webkit 27.2           | typed-map             |                                     1.41–2.10× |                              0 |
| webkit 27.2           | cached-reference      |                                     2.25–4.00× |                              0 |
| webkit 27.2           | wasm-simd64           |                                     1.00–1.75× |                              0 |
| webkit 27.2           | wasm-indexed64        |                                     1.33–2.10× |                              0 |
| webkit 27.2           | wasm-typed64          |                                     1.20–2.00× |                              0 |
| webkit 27.2           | wasm-score64          |                                     1.50–2.00× |                              0 |
| webkit 27.2           | wasm-cached-typed64   |                                     2.00–3.50× |                              0 |
| webkit 27.2           | wasm-cached-indexed64 |                                     2.00–3.50× |                              0 |
| webkit 27.2           | wasm-cached-score64   |                                     2.40–3.50× |                              0 |

As medições nos navegadores usam três rodadas rotativas, oito aquecimentos e doze amostras agrupadas por rodada (alvo de 8 ms, no máximo 32 chamadas por amostra), com uma página nova por implementação em cada rodada, em imagens sintéticas de tamanho 64, 256 e 513. Casos muito pequenos, sensíveis à resolução do timer, ficam nos dados brutos e fora da tabela de faixas de velocidade. A exatidão no Node cobre todo o corpus dos autores; as verificações nos navegadores cobrem os casos de teste sintéticos indicados, não o corpus completo nem o Safari de verdade. São testes do kernel da biblioteca, não uma revisão visual da demonstração.

## Recomendação

Priorize as variantes exatas medidas para a API comum. Contextos reutilizáveis, cache de referência fixa, mapas tipados e chamadas só com a pontuação são decisões separadas de ergonomia e de API, com custos diferentes de posse e de preparação. O SIMD Float64 pode ser avaliado como um recurso opcional com fallback síncrono em JavaScript. As variantes aproximadas precisam de tolerâncias explícitas para o erro da média e do mapa e de uma revisão dos limiares no nível da aplicação; a exatidão média ou a velocidade sozinhas não bastam. Mantenha o padrão fiel aos autores livre de mudanças silenciosas de suporte ou de precisão.

## Reproduzir

A partir do checkout do código-fonte, com a linha de base compilada e as dependências de desenvolvimento existentes:

```sh
node benchmarks/precision/check.mjs
node benchmarks/precision/accuracy.mjs
node benchmarks/precision/benchmark.mjs
PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS=1 SSIM_WEBKIT_EXECUTABLE=/tmp/ssim-webkit-launch node benchmarks/precision/browser.mjs
node scripts/report-precision.mjs
```

As variáveis do wrapper do WebKit servem só para esta máquina; ambientes comuns usam os motores do Playwright instalados. Gerar os kernels de novo ou recompilar o WASM muda as impressões digitais do código-fonte e exige novas validações e medições. Use `generate.mjs` e `build-wasm.mjs`, com `SSIM_CLANG` e `SSIM_WASM_LD` apontando para uma toolchain Clang/wasm-ld; nenhuma instalação no sistema nem dependência de produção é necessária. Todo o trabalho é local; nada foi enviado nem publicado.
