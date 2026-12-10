<!-- i18n source=f9f8eb0d1b14 -->

# Aplicações medidas além de uma única pontuação de qualidade

Este é um estudo exploratório local feito pelo projeto SSIM.js: 704 pares de imagens, 16 medições e uma regra de aplicação com dois limiares, com três chamadas repetidas por ferramenta. Ele testa políticas operacionais e alterações plantadas, não novos rótulos humanos. A equação SSIM canônica da referência dos autores, a pontuação, os valores padrão e as dependências de quem usa a biblioteca não mudam.

Medido em 2026-11-29T22:42:53.324Z; Node v24.22.3, AMD EPYC 9V74 80-Core Processor, Canvas 3.2.3. Os novos comparadores privados são ODiff 4.5.0, Resemble.js 5.0.0 e looks-same 10.0.1. A dependência opcional e obsoleta do Resemble no Canvas é substituída pela versão suportada 3.2.3; essa substituição faz parte do lock registrado.

## O que as medições sustentam

- **Diagnóstico regional de capturas de tela:** com a política de capturas sem perda, a média padrão detecta 40/112 alterações plantadas; o SSIM regional de 16×16 detecta 96/112. Os falsos alarmes na avaliação são 0/32 e 0/32, respectivamente. São resultados condicionados a interfaces geradas, não uma afirmação sobre detecção de defeitos em navegadores reais.
- **Uma verificação de cor separada:** SSIM regional mais RGB regional detecta 112/112 com 0/32 falsos alarmes. As alterações com a mesma luminância arredondada mostram por que o SSIM de luminância sozinho não garante a fidelidade de cor.
- **Verificação de duplicatas em miniaturas alinhadas:** o AUROC de avaliação do padrão é 1.000. No limiar calibrado de forma independente, ele rejeita 24/24 pares de imagens sem relação e rejeita por engano 0/72 transformações da mesma origem. Isso não é busca de duplicatas invariante a recorte, semântica nem em índices grandes.
- **Seleção de compressão:** é possível minimizar os bytes reais de um JPEG sob uma meta de SSIM escolhida por quem chama. A economia medida abaixo estabelece um compromisso de engenharia, não a aceitação por uma pessoa nem a superioridade sobre outra métrica perceptual.

As ferramentas dedicadas de pixels e a verificação RGB regional também pegam todos os 112 defeitos da política estrita sem falsos alarmes na avaliação. Neste piloto, o híbrido não detecta nada além do RGB regional sozinho. Esses resultados justificam diagnósticos úteis, não uma afirmação de superioridade do SSIM.

![Sondas verificadas na origem: ícone ausente, cor com luminância igual e marca minúscula](assets/application-probes.png)

## Política de capturas, agrupamento e calibração

Trinta e duas capturas de tela de origem, geradas de forma independente, usam texto, painéis, botões coloridos e ícones em 320×240 ou 768×512. As dez variantes de uma mesma origem ficam juntas: 16 origens calibram os limiares e 16 origens diferentes avaliam. Elas compartilham uma família de renderização sintética e uma pilha de fontes fixa; nenhum rótulo de site real ou de vários navegadores está implícito.

Para cada métrica contínua, a calibração toma a maior pontuação de dano entre as variantes de calibração aceitas e marca as pontuações estritamente maiores. Isso garante zero falsos alarmes na calibração, não zero falsos alarmes na avaliação. Nenhum rótulo de avaliação ajusta os limiares. O adaptador do looks-same retorna apenas igualdade, então a decisão booleana dele é avaliada diretamente, em vez de aplicar a um booleano um limiar aprendido sem sentido. Os erros de calibração dele continuam nos resultados brutos. O híbrido aplica um OR a dois limiares calibrados separadamente, SSIM regional e RGB regional; ele não é uma pontuação SSIM nova.

### Política de capturas sem perda

Aceite cópias exatas e ruído de arredondamento determinístico de ±1 por canal. Rejeite as sete classes de defeitos plantados. JPEG fica fora desta política. A avaliação tem 112 pares com defeito e 32 pares aceitos.

| Método                                 | AUROC de avaliação | Alterações detectadas / plantadas | Falsos alarmes / pares aceitos |
| -------------------------------------- | -----------------: | --------------------------------: | -----------------------------: |
| **SSIM.js Gaussian padrão**            |              0.714 |                    40/112 (35.7%) |                    0/32 (0.0%) |
| Média do SSIM.js em resolução completa |              0.643 |                    40/112 (35.7%) |                    1/32 (3.1%) |
| SSIM regional, 16×16                   |              0.893 |                    96/112 (85.7%) |                    0/32 (0.0%) |
| SSIM regional, 32×32                   |              0.893 |                    96/112 (85.7%) |                    0/32 (0.0%) |
| Pior janela SSIM individual            |              0.893 |                    96/112 (85.7%) |                    1/32 (3.1%) |
| SSIM.js Weber                          |              0.732 |                    56/112 (50.0%) |                    0/32 (0.0%) |
| BlazeDiff JS Gaussian                  |              0.786 |                    56/112 (50.0%) |                    0/32 (0.0%) |
| BlazeDiff Rust Gaussian                |              0.786 |                    56/112 (50.0%) |                    0/32 (0.0%) |
| pixelmatch                             |              1.000 |                  112/112 (100.0%) |                    0/32 (0.0%) |
| RMSE RGB global                        |              0.964 |                   104/112 (92.9%) |                    0/32 (0.0%) |
| RMSE RGB regional                      |              1.000 |                  112/112 (100.0%) |                    0/32 (0.0%) |
| Resemble.js                            |              1.000 |                  112/112 (100.0%) |                    0/32 (0.0%) |
| looks-same (decisão padrão fixa)       |              1.000 |                  112/112 (100.0%) |                    0/32 (0.0%) |
| ODiff                                  |              1.000 |                  112/112 (100.0%) |                    0/32 (0.0%) |
| **SSIM regional + verificação RGB**    |  — (dois limiares) |                  112/112 (100.0%) |                    0/32 (0.0%) |

As contagens por classe abaixo mostram **marcados / total**. Marcar uma alteração plantada é um acerto; marcar uma perturbação tolerada é um falso alarme. Nenhum método ganha crédito só por uma similaridade alta no quadro inteiro.

| Alteração plantada / perturbação tolerada | **SSIM.js Gaussian padrão** | SSIM regional, 16×16 | RMSE RGB regional | **SSIM regional + verificação RGB** | pixelmatch | ODiff | looks-same (decisão padrão fixa) |
| ----------------------------------------- | --------------------------: | -------------------: | ----------------: | ----------------------------------: | ---------: | ----: | -------------------------------: |
| identical                                 |                        0/16 |                 0/16 |              0/16 |                                0/16 |       0/16 |  0/16 |                             0/16 |
| rounding-noise                            |                        0/16 |                 0/16 |              0/16 |                                0/16 |       0/16 |  0/16 |                             0/16 |
| missing-icon                              |                        0/16 |                16/16 |             16/16 |                               16/16 |      16/16 | 16/16 |                            16/16 |
| missing-text                              |                        8/16 |                16/16 |             16/16 |                               16/16 |      16/16 | 16/16 |                            16/16 |
| moved-button                              |                        8/16 |                16/16 |             16/16 |                               16/16 |      16/16 | 16/16 |                            16/16 |
| color-only                                |                        0/16 |                 0/16 |             16/16 |                               16/16 |      16/16 | 16/16 |                            16/16 |
| border-line                               |                        8/16 |                16/16 |             16/16 |                               16/16 |      16/16 | 16/16 |                            16/16 |
| tiny-mark                                 |                        0/16 |                16/16 |             16/16 |                               16/16 |      16/16 | 16/16 |                            16/16 |
| blur                                      |                       16/16 |                16/16 |             16/16 |                               16/16 |      16/16 | 16/16 |                            16/16 |

### Política de capturas mais tolerante

Aceite também JPEG com qualidade .99 como perturbação tolerada, tanto na calibração quanto na avaliação. Isso pede de propósito que o detector tolere artefatos de codec e ainda pegue edições pequenas; algumas aplicações rejeitariam essa política. A avaliação tem 112 pares com defeito e 48 pares aceitos. O padrão detecta 40/112 e a regra regional de 16×16 detecta 96/112. Mudanças de política podem inverter ou enfraquecer uma vantagem aparente.

| Método                                 | AUROC de avaliação | Alterações detectadas / plantadas | Falsos alarmes / pares aceitos |
| -------------------------------------- | -----------------: | --------------------------------: | -----------------------------: |
| **SSIM.js Gaussian padrão**            |              0.762 |                    40/112 (35.7%) |                    0/48 (0.0%) |
| Média do SSIM.js em resolução completa |              0.714 |                    40/112 (35.7%) |                    1/48 (2.1%) |
| SSIM regional, 16×16                   |              0.881 |                    96/112 (85.7%) |                    0/48 (0.0%) |
| SSIM regional, 32×32                   |              0.881 |                    96/112 (85.7%) |                    0/48 (0.0%) |
| Pior janela SSIM individual            |              0.881 |                    96/112 (85.7%) |                    1/48 (2.1%) |
| SSIM.js Weber                          |              0.774 |                    56/112 (50.0%) |                    0/48 (0.0%) |
| BlazeDiff JS Gaussian                  |              0.833 |                    56/112 (50.0%) |                    0/48 (0.0%) |
| BlazeDiff Rust Gaussian                |              0.833 |                    56/112 (50.0%) |                    0/48 (0.0%) |
| pixelmatch                             |              0.988 |                   104/112 (92.9%) |                    0/48 (0.0%) |
| RMSE RGB global                        |              0.952 |                   104/112 (92.9%) |                    0/48 (0.0%) |
| RMSE RGB regional                      |              1.000 |                  112/112 (100.0%) |                    0/48 (0.0%) |
| Resemble.js                            |              1.000 |                  112/112 (100.0%) |                    0/48 (0.0%) |
| looks-same (decisão padrão fixa)       |              0.833 |                  112/112 (100.0%) |                  16/48 (33.3%) |
| ODiff                                  |              0.984 |                   104/112 (92.9%) |                    0/48 (0.0%) |
| **SSIM regional + verificação RGB**    |  — (dois limiares) |                  112/112 (100.0%) |                    0/48 (0.0%) |

## Verificação de quase duplicatas alinhadas

Use as primeiras 24 fotografias de referência do LIVE existentes, em ordem, redimensionadas para 320×240. Doze origens calibram e doze origens diferentes avaliam. As variantes da mesma origem são cópias, JPEG .85/.55, desfoque 3×3, translação de um pixel e um redimensionamento de ida e volta a 75%. Os negativos são duas outras fotografias da mesma partição. Os dois lados de um negativo ficam fora da partição oposta. A procedência da origem define a tarefa; são negativos limitados de propósito, não negativos difíceis e parecidos vindos de uma coleção de produção. Um dano maior significa “origem diferente”.

| Método                                 | AUROC de avaliação | Alterações detectadas / plantadas | Falsos alarmes / pares aceitos |
| -------------------------------------- | -----------------: | --------------------------------: | -----------------------------: |
| **SSIM.js Gaussian padrão**            |              1.000 |                    24/24 (100.0%) |                    0/72 (0.0%) |
| Média do SSIM.js em resolução completa |              1.000 |                    24/24 (100.0%) |                    0/72 (0.0%) |
| SSIM regional, 16×16                   |              0.972 |                      3/24 (12.5%) |                    2/72 (2.8%) |
| SSIM regional, 32×32                   |              0.985 |                     22/24 (91.7%) |                    1/72 (1.4%) |
| Pior janela SSIM individual            |              0.979 |                       0/24 (0.0%) |                    1/72 (1.4%) |
| SSIM.js Weber                          |              1.000 |                    24/24 (100.0%) |                    0/72 (0.0%) |
| BlazeDiff JS Gaussian                  |              1.000 |                    24/24 (100.0%) |                    0/72 (0.0%) |
| BlazeDiff Rust Gaussian                |              1.000 |                    24/24 (100.0%) |                    0/72 (0.0%) |
| pixelmatch                             |              1.000 |                    24/24 (100.0%) |                    0/72 (0.0%) |
| RMSE RGB global                        |              1.000 |                    24/24 (100.0%) |                    0/72 (0.0%) |
| RMSE RGB regional                      |              1.000 |                    24/24 (100.0%) |                    0/72 (0.0%) |
| Resemble.js                            |              1.000 |                    24/24 (100.0%) |                    0/72 (0.0%) |
| looks-same (decisão padrão fixa)       |              0.583 |                    24/24 (100.0%) |                  60/72 (83.3%) |
| ODiff                                  |              1.000 |                    24/24 (100.0%) |                    0/72 (0.0%) |
| **SSIM regional + verificação RGB**    |  — (dois limiares) |                    24/24 (100.0%) |                    2/72 (2.8%) |

A maioria das métricas contínuas, inclusive o erro RGB simples, também separa perfeitamente esses negativos fáceis de fotos sem relação. Este piloto mostra viabilidade, mas nenhuma vantagem específica do SSIM. Ele apoia avaliar o SSIM como verificador final depois de uma etapa barata de recuperação por hash ou embedding. Ele não mede recuperação, custo do índice de candidatos, conteúdo girado ou recortado, capturas independentes nem equivalência semântica. O comportamento com alinhamento de um pixel e reamostragem continua dependente da tarefa.

## Tamanho do JPEG / seleção por qualidade estrutural

Codifique cada uma das 24 miniaturas em oito configurações fixas de qualidade, decodifique e compare com o original usando o SSIM padrão da referência dos autores. Escolha o menor arquivo codificado real entre os candidatos que atingem cada meta. Os bytes de base vêm do mesmo codificador com qualidade .99; decodificar e codificar não contam como execução do SSIM. Cada candidato é inspecionado, em vez de supor que as pontuações sobem de forma monotônica com a qualidade do codificador.

| Meta de SSIM canônico | Fotos com uma configuração aprovada | Mediana de bytes economizados vs JPEG .99 | Mediana da qualidade JPEG escolhida |
| --------------------- | ----------------------------------: | ----------------------------------------: | ----------------------------------: |
| 0.95                  |                               24/24 |                                     70.5% |                                 0.8 |
| 0.99                  |                               24/24 |                                     38.2% |                                0.95 |

A meta é uma restrição numérica escolhida por quem chama, não um rótulo humano de aprovado ou reprovado. Os resultados dependem do conteúdo, do codificador, da subamostragem de croma e do tamanho da imagem; eles não mostram que SSIM .99 significa “visualmente sem perda” nem protegem contra alterações só de cor. Verificações de qualidade de quadros de vídeo podem reaproveitar esse padrão para quadros alinhados, mas cintilação temporal e codecs de vídeo não foram testados.

## Como usar o SSIM regional sem mudar a métrica de referência

Peça `ssim(a,b,{downsample:false,map:true})`. Mantenha `.mssim` como a média SSIM canônica. Inspecione à parte uma média quadrada deslizante sobre `.ssim_map`; a [implementação O(largura × altura)](../benchmarks/applications/regions.mjs) do estudo encontra a pior região de 16×16 ou 32×32. A saída é uma agregação de diagnóstico com outro pooling. Ela não é a média SSIM publicada pelos autores.

Na configuração de 11×11 em resolução completa usada aqui, uma região do mapa que começa em `(left,top)` com tamanho `w×h` cobre os pixels de entrada `(left,top,w+10,h+10)`. Essa é a união dessas janelas locais, não uma segmentação exata do defeito. A região pode incluir pixels sem alteração. Mapas subamostrados precisam de um mapeamento adicional de escala e origem; este estudo evita essa ambiguidade desativando a escala nos diagnósticos regionais.

O processamento da pior região evita diluir um defeito pequeno no quadro inteiro. Ele também faz com que a sensibilidade a perturbações e o tamanho da região importem. A verificação RGB complementa o SSIM de luminância e continua sendo uma regra de aplicação separada. Essas sondas ignoram o canal alfa; entradas transparentes precisam de uma política de composição definida. Alinhamento arbitrário, ignorar regiões dinâmicas e gerenciamento de cor não são propriedades automáticas do SSIM.

## Direções para métricas de qualidade

O [estudo separado de qualidade multiescala fixa e sensível à cor](Quality-directions.md) recalcula as previsões em todas as 964 imagens distorcidas existentes com avaliação humana. Ele testa algoritmos diferentes de forma explícita e mantém intacto o contrato SSIM canônico desta biblioteca.

## Integridade e limites da medição

Todas as ferramentas recebem os mesmos pixels RGBA opacos; as APIs que aceitam imagens codificadas recebem codificações PNG desses pixels. As entradas e os buffers codificados têm hashes. Todo resultado precisa ser finito e idêntico em três chamadas repetidas; as entradas recebem hash antes e depois. Scripts de origem, protocolo, locks, o bundle atual e os binários nativos recebem impressão digital antes e depois do estudo e são verificados de novo por este gerador de relatório. O relatório reconstrói de forma independente os limiares, as contagens de confusão e os AUROCs a partir das pontuações brutas dos pares e verifica os agregados armazenados. Sete testes de pesquisa verificam empates de posto, janelas deslizantes contra retângulos exaustivos, pontuações negativas, cegueira a cor, tratamento de empates e separação da calibração.

Os cronômetros têm domínios separados. O núcleo do SSIM.js, o pixelmatch e as outras APIs RGBA recebem pixels decodificados. Resemble e looks-same decodificam PNGs; o ODiff também faz IPC local e grava um PNG de diferença temporário, porque a API de servidor dele exige uma saída. A codificação PNG fica fora de todos os cronômetros de comparação. Três repetições intercaladas são tempos de diagnóstico, não execuções de throughput aquecido em processos independentes nem uma classificação justa de desempenho entre esses domínios. Use [o benchmark controlado de bibliotecas](Comparison.md) e [as medições em Rust com pares que mudam](Rust-changing-images.md) para essas afirmações.

O estudo é exploratório e pequeno. Rótulos de defeitos sintéticos não medem o quanto uma pessoa percebe, a gravidade, a acessibilidade nem a importância funcional. Os limiares não são padrões universais. Esses modelos não são um benchmark intocado de aplicações reais. Os resultados existentes de avaliação humana no LIVE e no IVC continuam como [evidência](Reference-fidelity.md) separada, assim como a [exploração de qualidade aprendida](../benchmarks/applications/README.md#next-evidence).

## Reproduzir

```sh
npm ci
npm run build
npm ci --prefix benchmarks/competitors
npm ci --prefix benchmarks/applications
node --test --experimental-test-isolation=none spec/research/applications.spec.mjs
node benchmarks/applications/study.mjs
node scripts/report-applications.mjs
node scripts/illustrate-applications.mjs
```

O ODiff precisa do binário local da plataforma suportada. Os caminhos do snapshot fixado hoje apontam para Linux x64; outras plataformas precisam registrar os caminhos reais dos bindings, em vez de fingir que existem resultados nativos. `--quick` é um smoke test e não gera este relatório. [Pares brutos, limiares, falhas e tempos](../benchmarks/applications/results/study.json), a [política congelada](../benchmarks/applications/protocol.json) e a [construção dos casos de teste](../benchmarks/applications/fixtures.mjs) estão no repositório. Nada deste estudo privado é distribuído com a biblioteca.
