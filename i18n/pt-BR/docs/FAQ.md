<!-- i18n source=093d8dd76a5d -->

# Perguntas frequentes

## Qual versão este guia descreve?

O SSIM.js 5. Gaussian é o padrão e Weber é a alternativa. Se você está atualizando, leia o [guia de atualização](Migration.md).

## Que entrada o SSIM.js aceita?

Dois objetos RGBA decodificados com `width`/`height` inteiros positivos e iguais, e exatamente `width * height * 4` bytes em `data`. `ImageData` do navegador, `Uint8Array`, `Uint8ClampedArray` e `Buffer` do Node funcionam. Decodifique os arquivos ou as URLs primeiro; a comparação em si é síncrona. Veja os [exemplos de carregamento de imagens](Node-and-Browsers.md).

O canal alfa é ignorado. Se a transparência renderizada importa, componha as imagens transparentes sobre o mesmo fundo antes de comparar. Aplique a mesma orientação, o mesmo tratamento de cor e as mesmas dimensões às duas imagens. A biblioteca não as alinha nem as redimensiona.

## Qual algoritmo devo escolher?

| Objetivo                                                          | Seleção                |
| ----------------------------------------------------------------- | ---------------------- |
| Coincidir com as pontuações publicadas pelos autores              | `ssim(a, b)`, o padrão |
| Gastar menos tempo por comparação e aceitar pontuações diferentes | `{ ssim: 'weber' }`    |

Weber leva 35% do tempo do Gaussian, e as pontuações dele diferem das publicadas em 0.024 em média. [Algoritmos](Algorithms.md) traz todos os números, incluindo a concordância com avaliações humanas; [Fidelidade à referência](Reference-fidelity.md) traz a configuração exata.

## O pacote npm inclui uma CLI para arquivos de imagem?

O manifesto do pacote atual não expõe nenhuma CLI de carregamento de imagens. Use o exemplo executável com arquivos no Node em [Node e navegadores](Node-and-Browsers.md). Os comandos `research` e de validação do repositório são ferramentas de desenvolvimento e reprodução, não uma API pública alternativa para carregar imagens.

## Onde está o mapa local?

O resultado padrão contém a pontuação média. Peça `{ map: true }` para incluir `ssim_map`. Todas as janelas locais necessárias continuam contribuindo quando você pede só a pontuação; é uma escolha sobre a saída e a alocação de memória, não um algoritmo de SSIM esparso ou aproximado.

## A pontuação é uma porcentagem? Ela pode ser negativa?

O SSIM é uma medida de similaridade, não uma porcentagem nem uma probabilidade. Uma covariância negativa pode produzir pontuações negativas; um tabuleiro de xadrez com o contraste invertido é um exemplo analítico. Não limite os valores devolvidos antes da validação numérica. Em geral, uma pontuação média maior indica mais similaridade com a configuração escolhida.

Não existe um limiar universal de aprovação. Calibre-o com exemplos representativos e com os tipos de mudança que a sua aplicação considera aceitáveis.

## Uma pontuação de 1 prova que todos os pixels são idênticos?

Não. O canal alfa é ignorado; cores diferentes podem ter a mesma luminância; a subamostragem e a seleção de janelas podem esconder diferenças locais. Outras bibliotecas também podem usar regras de pooling diferentes. Se você precisa de igualdade exata byte a byte, compare diretamente os buffers decodificados. O SSIM responde a uma pergunta de similaridade estrutural.

## mssim significa SSIM multiescala?

Não. O campo `mssim` do resultado é a **média das pontuações locais de SSIM**. Ele não é o MS-SSIM, o algoritmo multiescala, que é outro. Os arquivos de pesquisa de MS-SSIM e IW-SSIM deste repositório não acrescentam esses algoritmos à API de execução.

## maxSize limita as duas dimensões da imagem?

Não. Com a subamostragem automática, o passo se baseia na dimensão menor; `maxSize` é um parâmetro de escala, não uma garantia de tamanho de saída. Uma imagem de 512×512 com `maxSize: 256` usa passo 2, mantém 256×256 amostras e gera um mapa de 246×246 com uma janela densa de 11 pixels. Uma imagem de 256×1024 usa passo 1 e mantém as suas dimensões. Use `downsample: false` para manter todas as amostras da entrada, aceitando o trabalho extra.

## Por que uma imagem pequena lança RangeError?

As janelas do Gaussian e do Weber precisam caber depois da subamostragem. Os dois mantêm tamanhos pares quando pedidos. Veja as regras de validação em [Uso](Usage.md).

## Por que navegadores ou decodificadores produzem pontuações diferentes?

Compare primeiro os bytes RGBA decodificados e depois a versão do pacote, o perfil, a escala de cinza, a subamostragem e as configurações de janela. O gerenciamento de cor, a orientação e a composição do canal alfa podem mudar as entradas. Compartilhar um caso de teste já decodificado isola a biblioteca das diferenças entre decodificadores.

## É preciso WASM ou um executável nativo?

Não. A biblioteca é JavaScript síncrono, sem dependências em tempo de execução. Os protótipos próprios em WASM e Go foram medidos e descartados porque não justificavam a publicação. Isso não prova que qualquer projeto em WASM seria mais lento. Comparações externas com SIMD têm contratos diferentes de precisão e de saída. Veja [Desempenho](Performance.md).

## Como mantenho uma interface de navegador responsiva?

Execute comparações grandes em um worker. O carregamento e a decodificação podem ser assíncronos, mas o `ssim` em si é síncrono. O [exemplo com worker](Node-and-Browsers.md#browser-worker) tira a comparação da thread principal. O resultado `performance` é uma medida aproximada de milissegundos decorridos, não uma garantia de desempenho portável.

## Quais navegadores são suportados?

Navegadores evergreen: as versões estáveis atual e anterior do Chrome, Edge, Firefox e Safari. O build é ES2022, e navegadores mais antigos não são testados.

A CI executa os builds ESM e de script nas versões atuais do Chromium, Firefox e WebKit pelo Playwright, e no Safari no macOS. Veja [Como o SSIM.js é verificado](Validation.md#browsers).
