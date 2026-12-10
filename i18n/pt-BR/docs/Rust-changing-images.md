<!-- i18n source=28757c556848 -->

# Comparação com Rust com imagens que mudam

Medido em 2026-11-29T22:17:59.913Z em AMD EPYC 9V74 80-Core Processor, v24.22.3, linux/x64. Estas são medições feitas pelo próprio projeto, pela API, de @blazediff/ssim-native@6.2.1 e das implementações atuais do SSIM.js em JavaScript e das implementações exatas de pesquisa; não são números copiados dos autores das bibliotecas. O binding nativo de Rust fixado é obrigatório; o hash do binário dele fica registrado.

## Caso principal: as duas imagens mudam

Cada chamada passa para outro de oito pares pré-decodificados, alocados de forma independente. Dentro de cada par, o mesmo deslocamento de cor é aplicado às duas entradas originais, o que mantém as diferenças originais de edição local e de compressão entre elas. O conteúdo de cada par é diferente do par seguinte. O conjunto de 1080p ocupa cerca de 126 MiB. É um conjunto de trabalho rotativo e finito, não um fluxo infinito de imagens únicas nem uma garantia de caches de hardware frios.

As variantes com contexto de referência refazem a preparação da referência e os dois campos de momentos gaussianos **dentro da chamada medida** sempre que a referência muda. Nenhuma pontuação salva nem estatística de uma referência antiga pode ser usada para o novo par.

| Carga de trabalho | JS atual | JS com contexto de referência | SIMD exato | SIMD exato com contexto de referência | Gaussian em Rust |
| ----------------- | -------: | ----------------------------: | ---------: | ------------------------------------: | ---------------: |
| tiny-ui           |  0.24 ms |                       0.24 ms |    0.11 ms |                               0.14 ms |          0.05 ms |
| noise-256         |  4.27 ms |                       3.91 ms |    1.87 ms |                               2.46 ms |          0.78 ms |
| photo-jpeg        | 11.86 ms |                      10.90 ms |    5.87 ms |                               6.66 ms |          1.81 ms |
| ui-1024           | 11.76 ms |                      13.41 ms |    9.69 ms |                              10.49 ms |          2.86 ms |
| noise-1024        | 15.53 ms |                      13.36 ms |    9.74 ms |                              10.66 ms |          2.83 ms |
| identical-1024    | 15.12 ms |                      13.60 ms |    9.68 ms |                              10.54 ms |          2.73 ms |
| ui-1080p          | 24.43 ms |                      28.37 ms |   24.09 ms |                              26.77 ms |          8.52 ms |

O SIMD exato sem cache vence Rust em 0/7 casos de teste (2.07–3.55× a latência de Rust). A versão com contexto de referência, com o custo de refazê-lo, vence em 0/7 (2.67–3.86× a latência de Rust). Um ganho com referência em cache medido em outra carga de trabalho não é um ganho de velocidade universal para pares novos quaisquer.

## Fluxo separado: referência estável, comparação que muda

A referência original fica fixa; cada imagem de comparação tem uma pequena edição local diferente. As implementações com cache guardam as amostras preparadas da referência e dois campos filtrados. Elas ainda preparam a nova comparação e recalculam seus três campos que mudam em cada chamada. A construção da referência, feita uma vez, fica fora do tempo em regime aquecido e é registrada nas amostras brutas de preparação. A API pública de Rust usada aqui não expõe um contexto equivalente de referência preparada, então a API normal dela é chamada todas as vezes.

| Carga de trabalho | JS atual | JS com contexto de referência | SIMD exato | SIMD exato com contexto de referência | Gaussian em Rust |
| ----------------- | -------: | ----------------------------: | ---------: | ------------------------------------: | ---------------: |
| tiny-ui           |  0.22 ms |                       0.12 ms |    0.10 ms |                               0.07 ms |          0.05 ms |
| noise-256         |  4.16 ms |                       2.69 ms |    1.73 ms |                               1.11 ms |          0.77 ms |
| photo-jpeg        | 11.96 ms |                       6.39 ms |    5.80 ms |                               3.28 ms |          1.82 ms |
| ui-1024           | 11.33 ms |                       7.51 ms |    9.75 ms |                               5.15 ms |          2.67 ms |
| noise-1024        | 14.71 ms |                       6.82 ms |    9.87 ms |                               5.22 ms |          2.72 ms |
| identical-1024    | 13.65 ms |                       6.76 ms |    9.49 ms |                               5.18 ms |          2.79 ms |
| ui-1080p          | 24.56 ms |                      14.21 ms |   24.51 ms |                              12.42 ms |          8.89 ms |

O SIMD exato com cache vence Rust em 0/7 casos de teste (1.39–1.93× a latência de Rust). É um benefício condicionado a um fluxo com referência estável, não a afirmação principal sobre a API padrão.

## Controles e interpretação

O controle com o mesmo par fornece repetidamente o par original e os mesmos buffers:

| Carga de trabalho | JS atual | JS com contexto de referência | SIMD exato | SIMD exato com contexto de referência | Gaussian em Rust |
| ----------------- | -------: | ----------------------------: | ---------: | ------------------------------------: | ---------------: |
| tiny-ui           |  0.31 ms |                       0.16 ms |    0.10 ms |                               0.07 ms |          0.05 ms |
| noise-256         |  4.30 ms |                       2.16 ms |    1.78 ms |                               1.09 ms |          0.78 ms |
| photo-jpeg        | 12.09 ms |                       5.58 ms |    5.62 ms |                               3.17 ms |          3.16 ms |
| ui-1024           | 12.06 ms |                       6.92 ms |    9.63 ms |                               5.16 ms |          5.48 ms |
| noise-1024        | 15.32 ms |                       7.03 ms |    9.54 ms |                               5.06 ms |          5.61 ms |
| identical-1024    | 14.41 ms |                       6.84 ms |    9.95 ms |                               5.11 ms |          5.58 ms |
| ui-1080p          | 26.50 ms |                      14.19 ms |   24.51 ms |                              12.22 ms |         17.78 ms |

O controle com buffers rotativos copia o mesmo conteúdo de pixels original para oito pares de buffers independentes. Ele ajuda a separar os efeitos de endereço e de localidade dos dados dos efeitos de um conteúdo de imagem diferente. Neste controle, os contextos de referência também são refeitos dentro de cada chamada:

| Carga de trabalho | JS atual | JS com contexto de referência | SIMD exato | SIMD exato com contexto de referência | Gaussian em Rust |
| ----------------- | -------: | ----------------------------: | ---------: | ------------------------------------: | ---------------: |
| tiny-ui           |  0.23 ms |                       0.24 ms |    0.10 ms |                               0.14 ms |          0.05 ms |
| noise-256         |  4.29 ms |                       4.00 ms |    1.75 ms |                               2.39 ms |          0.78 ms |
| photo-jpeg        | 12.05 ms |                      10.72 ms |    5.76 ms |                               6.69 ms |          1.81 ms |
| ui-1024           | 12.17 ms |                      13.39 ms |    9.68 ms |                              10.57 ms |          2.79 ms |
| noise-1024        | 15.02 ms |                      13.39 ms |   10.00 ms |                              10.65 ms |          2.75 ms |
| identical-1024    | 13.86 ms |                      13.28 ms |    9.69 ms |                              10.90 ms |          2.79 ms |
| ui-1080p          | 25.51 ms |                      27.71 ms |   24.98 ms |                              25.63 ms |          7.84 ms |

Mudar os pixels muda tanto a localidade quanto a carga numérica. As diferenças entre os modos não devem ser atribuídas apenas a acertos de cache. A geração do conjunto de entradas, os hashes únicos dos bytes e os hashes das referências ficam guardados. Uma passagem exploratória anterior deslocava as duas imagens de forma independente; este protocolo final preserva a relação de edição local entre elas e acrescenta o controle com pixels idênticos e buffers diferentes.

## O que “aquecido” significa

Todas as implementações fazem a comparação de novo em cada chamada medida. Aquecido significa que a preparação do código, da instância e do espaço de trabalho já terminou; não significa que os resultados das comparações ficam memorizados. Só os contextos de referência citados explicitamente guardam dados preparados específicos de uma imagem, e só o modo com referência estável se beneficia de guardá-los entre chamadas. A função pública atual `ssim(a,b)` não guarda em cache resultados de imagens nem estatísticas de referência.

Três rodadas usam um processo Node novo por implementação e modo (60 processos, cada um rodando sete casos de teste) e alternam a ordem dos processos. Cada caso de teste tem oito aquecimentos, doze amostras por rodada, lotes com alvo de 8 ms limitados a 32 chamadas e GC fora do cronômetro. As medianas usam todas as 36 amostras. Todas as linhas são só com a pontuação, com os mesmos bytes RGBA originais decodificados, janelas gaussianas nominais de 11×11 e constantes padrão. Entram na medição a validação, a preparação, as cópias comuns das entradas, a filtragem, o pooling, as alocações e as reconstruções de cache necessárias. Ficam de fora as importações, a decodificação, a geração do conjunto e a preparação feita uma única vez. As primeiras chamadas medidas registradas acontecem depois das verificações prévias de correção e não são medições de partida a frio. Os padrões de threads não mudam; estes são tempos de relógio, não custos de CPU normalizados.

## Precisão e verificações independentes

Cada implementação que não é Rust é verificada contra a pontuação atual em JavaScript de referência dos autores para cada par dos conjuntos que mudam; as pontuações coincidem bit a bit. As entradas recebem hash antes e depois da medição. As medianas das amostras brutas e os agregados de erro da pontuação são recalculados ao gerar este relatório. Os hashes do código-fonte e do binding são verificados antes e depois da execução e de novo durante a geração do relatório.

O pipeline Gaussian público de Rust fixado difere no pré-processamento e na parte numérica, e não se afirma que ele retorne pontuações SSIM idênticas. Na execução separada com os 1,167 registros publicados completos, o erro máximo dele em relação às pontuações dos autores é 0.1213, contra 8.17e-14 do perfil dos autores no SSIM.js. É uma medição de fidelidade à referência, não uma afirmação sobre a linguagem Rust nem sobre a qualidade perceptual em geral. Testes independentes de momentos centrados, de pontuações negativas e de imagens constantes analíticas complementam as verificações contra os valores publicados.

## Por que 11×11 é especializado

O padrão dos autores no MATLAB é `fspecial('gaussian',11,1.5)`; consulte [a referência preservada](../assets/ssim/ssim.m#L98). Outros tamanhos de janela continuam sendo parâmetros válidos e são suportados pelo JavaScript de produção. Reproduzir os resultados padrão publicados por eles exige justamente a configuração padrão.

Os kernels WASM de pesquisa usam laços e tamanhos de anel fixos de 11 coeficientes para que o compilador especialize esse caso comum sem mudar nenhum peso nem nenhuma posição de janela. O kernel JavaScript de produção é genérico; o desenrolamento experimental de 11 coeficientes em JavaScript não foi adotado porque não melhorava o desempenho de forma consistente. Um caminho rápido compilado que venha a ser distribuído precisa manter uma implementação genérica ou um fallback para janelas, constantes e pré-processamento personalizados. Reduzir o tamanho da janela para ganhar velocidade muda a configuração da comparação; não é uma otimização de implementação neutra em relação à fidelidade.

## Reproduzir e inspecionar

```sh
node benchmarks/precision/rust-changing.mjs
node scripts/report-rust-changing.mjs
```

Use as dependências de comparação existentes do repositório, as privadas, e o núcleo compilado. As [execuções brutas, os hashes dos bytes, as pontuações e as amostras de preparação](../benchmarks/precision/results/rust-changing.json) contêm os quatro modos e o snapshot exato do código-fonte. `--quick` é um smoke test e não consegue gerar este relatório. As implementações de pesquisa continuam isoladas; este trabalho não muda o runtime nem a API e não faz nenhuma escrita remota.
