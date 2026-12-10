<!-- i18n source=f9ece808a7a4 -->

# Uma métrica estrutural diferente consegue ordenar a qualidade melhor?

Este estudo executou localmente quatro configurações fixas de métrica em todos os 964 registros de imagens distorcidas do LIVE e do IVC que já vêm com este repositório. Ele explora se avaliação multiescala, croma explícito e um pooling diferente justificam uma métrica de qualidade opcional separada. Ele não modifica a pontuação da referência dos autores do SSIM.js nem estabelece a conformidade matemática de uma métrica nova.

## Ordenação de qualidade medida

Um Spearman maior significa uma concordância de ordenação mais forte com as avaliações humanas existentes. O DMOS do LIVE é negado; o MOS do IVC é usado diretamente. São previsões medidas e postos recalculados, não correlações citadas do autor de um pacote.

Correlações com todas as amostras disponíveis, com a cobertura informada por métrica:

| Métrica fixa                   | Spearman no LIVE (registros) | Spearman no IVC (registros) |
| ------------------------------ | ---------------------------: | --------------------------: |
| SSIM.js Gaussian canônico      |               0.947904 (779) |              0.901820 (185) |
| BlazeDiff Rust MS-SSIM         |               0.950811 (779) |              0.859713 (185) |
| BlazeDiff Rust Lab / croma .25 |               0.922037 (779) |              0.825639 (185) |
| Mesmo perfil Lab + pooling MAD |               0.927338 (758) |              0.851727 (185) |

O perfil MAD falha em 21 registros do LIVE. Para comparar os mesmos registros nos quatro perfis, a tabela seguinte restringe o LIVE aos 758 registros em que todos os perfis são finitos. **A correlação canônica com o LIVE completo continua sendo 0.947904; o valor menor do subconjunto não é uma regressão da biblioteca.** Os intervalos de bootstrap abaixo se referem a esse subconjunto comum.

| Métrica fixa                   | Spearman no LIVE | Spearman no IVC |
| ------------------------------ | ---------------: | --------------: |
| SSIM.js Gaussian canônico      |         0.943774 |        0.901820 |
| BlazeDiff Rust MS-SSIM         |         0.946864 |        0.859713 |
| BlazeDiff Rust Lab / croma .25 |         0.915726 |        0.825639 |
| Mesmo perfil Lab + pooling MAD |         0.927338 |        0.851727 |

| Conjunto de dados | Todos os registros | Registros finitos em comum | Grupos de conteúdo |
| ----------------- | -----------------: | -------------------------: | -----------------: |
| LIVE              |                779 |                        758 |                 29 |
| IVC               |                185 |                        185 |                 10 |

Saídas não finitas por perfil: SSIM.js Gaussian canônico: LIVE 0, IVC 0; BlazeDiff Rust MS-SSIM: LIVE 0, IVC 0; BlazeDiff Rust Lab / croma .25: LIVE 0, IVC 0; Mesmo perfil Lab + pooling MAD: LIVE 21, IVC 0. As correlações usam o mesmo subconjunto finito nos quatro perfis dentro de cada conjunto de dados. A linha de base canônica também é verificada de forma independente em cada registro original contra o valor publicado, e as correlações dela com o conjunto de dados completo coincidem com o relatório de referência anterior.

### Incerteza vinda do conteúdo de origem

Quinhentas amostras de bootstrap pareadas por conteúdo de origem, com semente 20261129, produzem estes intervalos descritivos de 95% para a diferença:

| Diferença em relação ao SSIM canônico | Intervalo pareado por conteúdo no LIVE | Intervalo pareado por conteúdo no IVC |
| ------------------------------------- | -------------------------------------: | ------------------------------------: |
| BlazeDiff Rust MS-SSIM                |                       -0.0004 a 0.0060 |                     -0.0863 a -0.0045 |
| BlazeDiff Rust Lab / croma .25        |                      -0.0344 a -0.0216 |                     -0.1396 a -0.0175 |
| Mesmo perfil Lab + pooling MAD        |                      -0.0229 a -0.0098 |                     -0.0868 a -0.0143 |

Eles são condicionados às quatro escolhas fixas de métrica, não são intervalos simultâneos, novos julgamentos humanos nem confirmação em um conjunto de dados novo. Nenhuma métrica foi ajustada e nenhum peso de croma ou parâmetro de pooling foi calibrado depois de observar esta execução. As imagens existentes do LIVE e do IVC já orientaram pesquisas anteriores, então não servem como confirmação externa intocada. As contagens de grupos de conteúdo, as exclusões por valores não finitos e as previsões brutas continuam visíveis.

## O que muda exatamente entre os perfis

- **SSIM.js canônico:** o padrão Gaussian atual dos autores, sem mudanças, recalculado para cada imagem e verificado contra as médias publicadas com diferença de até 1e-10.
- **Rust MS-SSIM fixado:** o padrão público de cinco escalas do @blazediff/ssim-native 6.2.1, com o pooling por produto e os pesos padrão dele.
- **Lab/croma:** o pipeline perceptual do mesmo pacote, cor Lab explícita, peso de croma .25 e pooling pela média; as outras configurações são os padrões públicos.
- **Lab/MAD:** o mesmo perfil Lab/croma com pooling MAD e peso de desvio 1.

Os pipelines externos diferem na preparação, na precisão, no tratamento de escala, na combinação de canais e no pooling. Uma diferença de correlação não pode ser atribuída a um único parâmetro como efeito causal controlado. O peso de croma .25 é uma escolha exploratória fixa, não um valor recomendado nem calibrado de forma universal. Essas pontuações vêm de algoritmos diferentes e não podem substituir a média SSIM dos autores com a alegação de resultados idênticos.

## Implicações para a biblioteca

Preserve o SSIM canônico e os testes contra a referência publicada como um contrato claro. Os diagnósticos regionais do mapa já oferecem uma melhora mensurável na tarefa de defeitos locais plantados do [estudo de aplicações](Applications.md), sem mudar os cálculos locais do SSIM. Eles também se saem pior que a média na tarefa de duplicatas construída, então políticas de aplicação diferentes devem continuar explícitas.

Trate a qualidade multiescala e sensível à cor como um algoritmo opcional separado só se ela compensar o custo em dados independentes e tiver uma referência matemática validada. Um critério de adoção confiável inclui resultados por distorção e validação por grupo de origem no KADID-10k ou no BAPPS; o ganho anterior do modelo aprendido no LIVE e a regressão no IVC já mostram por que otimizar um único corpus não basta. Desempenho, inicialização, tamanho do bundle e comportamento com RGB, alfa e gerenciamento de cor precisam ser medidos como chamadas públicas completas antes de qualquer distribuição.

O núcleo voltado a quem usa a biblioteca continua sendo JavaScript sem dependências. Este experimento não adicionou nenhuma dependência Rust ou nativa, modelo aprendido, peso de croma, novo padrão de pooling nem API pública. Os tempos por chamada nos dados brutos incluem chamadas completas com RGBA decodificado, mas são diagnósticos, não uma comparação isolada de throughput. A [evidência de desempenho existente](Rust-changing-images.md) continua separada.

## Reproduzir e inspecionar

Use as instalações de comparadores existentes, na raiz e privadas, e o ambiente de análise NumPy/SciPy fixado nos [requisitos de referência](../generate/reference-requirements.txt).

```sh
node benchmarks/applications/quality-variants.mjs
python scripts/analyze-application-quality.py
node scripts/report-application-quality.mjs
```

[Previsões brutas, hashes das imagens codificadas e decodificadas e opções fixas](../benchmarks/applications/results/quality-variants.json); [correlações e bootstrap pareado](../benchmarks/applications/results/quality-analysis.json). As fontes e o binário nativo recebem hash antes e depois da execução; a geração do relatório os verifica de novo e recalcula o Spearman em JavaScript de forma independente, comparando com os resultados do SciPy. O uso dos conjuntos de dados não adiciona essas imagens aos pacotes distribuídos nem altera a procedência existente delas.
