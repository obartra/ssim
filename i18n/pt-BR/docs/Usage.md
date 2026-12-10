<!-- i18n source=968d0030c785 -->

# Uso

```js
import { ssim } from 'ssim.js'
const { mssim, performance } = ssim(image1, image2, options)
// Request local scores when needed:
const { ssim_map } = ssim(image1, image2, { ...options, map: true })
```

`image1` e `image2` são objetos RGBA decodificados com `width` e `height` inteiros positivos e iguais, e um `Uint8ClampedArray` ou `Uint8Array` (incluindo o `Buffer` do Node) chamado `data` com `width * height * 4` valores. Use o `ImageData` do navegador ou monte o mesmo formato a partir de um decodificador. Um caminho, uma URL ou um buffer de imagem codificada não é um objeto de dados de imagem. Decodifique primeiro; o carregamento fica fora da API síncrona de comparação.

O canal alfa não entra na conversão para escala de cinza. Em comparações sensíveis à transparência, componha antes as duas imagens sobre o mesmo fundo. Alinhe as imagens e aplique a mesma orientação e o mesmo tratamento de cor no seu decodificador. O SSIM não faz registro de imagens, não detecta objetos nem compensa deslocamentos.

## Escolha um algoritmo

O padrão é o Gaussian com as configurações de referência dos autores: `ssim: 'gaussian'`, `rgb2grayVersion: 'matlab'` e `downsample: 'wang'`. `{ ssim: 'weber' }` seleciona o Weber, que tem os seus próprios padrões: `rgb2grayVersion: 'integer'` e `downsample: 'original'`. Veja em [Algoritmos](Algorithms.md) quanto custa cada escolha, e também [Fidelidade à referência](Reference-fidelity.md).

O padrão devolve a pontuação média. `map: true` acrescenta o mapa numérico local; omiti-lo não muda o cálculo nem a precisão da pontuação.

## Opções

| Opção             | Padrão       | Valores aceitos / comportamento                                      |
| ----------------- | ------------ | -------------------------------------------------------------------- |
| `map`             | `false`      | Booleano; aloca e devolve o mapa local só quando é true              |
| `ssim`            | `'gaussian'` | `'gaussian'`, `'weber'`                                              |
| `windowSize`      | `11`         | Tamanho da janela local; use um inteiro positivo                     |
| `k1`              | `0.01`       | Primeira constante de estabilidade, não negativa                     |
| `k2`              | `0.03`       | Segunda constante de estabilidade, não negativa                      |
| `bitDepth`        | `8`          | Profundidade de bits do canal usada nas constantes de faixa dinâmica |
| `downsample`      | `'wang'`     | `'wang'`, `'original'` ou `false`; `'fast'` equivale a `false`       |
| `maxSize`         | `256`        | Parâmetro de escala usado pela subamostragem `wang` / `original`     |
| `rgb2grayVersion` | `'matlab'`   | `'integer'`, `'original'` ou `'matlab'`                              |

Os padrões mostrados são os do Gaussian. O Gaussian coincide com a referência dos autores; o Weber usa janelas de caixa densas e leva menos tempo. As pontuações dos dois não são intercambiáveis. Qualquer outro valor de `ssim` lança `TypeError`.

A subamostragem original aplica um filtro passa-baixa e um passo inteiro derivado do tamanho da imagem e de `maxSize`; ela não garante um limite estrito para as dimensões da saída. `false` pula essa etapa, assim como `'fast'`. O pacote nunca redimensiona uma imagem ao carregá-la.

`bitDepth` afeta as constantes de estabilidade, não a decodificação nem o armazenamento da imagem. Mudá-lo não converte uma entrada de 8 bits em dados de maior precisão. Constantes de estabilidade zero podem gerar divisões indefinidas no Weber. O perfil `gaussian` preserva a regra por partes dos autores para regiões degeneradas. Use os padrões, a menos que esteja reproduzindo uma configuração de referência específica.

## Subamostragem e tamanho do mapa

Para `original` e `wang`, o passo é `max(1, round(min(width,height) / (maxSize ?? 256)))`. As dimensões mantidas são `ceil(width / stride)` por `ceil(height / stride)`. `maxSize` não é um limite para a dimensão maior. Um mapa denso k×k tem então a largura/altura mantida menos k mais um. Os dois algoritmos mantêm o tamanho de janela pedido.

Os dois modos automáticos diferem na origem da janela de média para passos pares. `wang` segue o código MATLAB dos autores; `original` é o padrão do Weber. Os dois convertem RGB em luminância arredondada para byte antes de tirar a média. Só o Weber arredonda depois as amostras médias para inteiros. `false` e `'fast'` deixam os pixels sem escala; faça explicitamente qualquer redimensionamento desejado antes da comparação.

## Resultados

| Campo         | Significado                                                                                         |
| ------------- | --------------------------------------------------------------------------------------------------- |
| `mssim`       | Pontuação média de similaridade estrutural; não é a métrica multiescala MS-SSIM, que é outra        |
| `ssim_map`    | `{ width, height, data }` com as pontuações locais em ordem por linhas, presente só com `map: true` |
| `performance` | Tempo decorrido da comparação em milissegundos, sem contar a decodificação                          |

As dimensões do mapa dependem da subamostragem e da implementação. Não suponha que o mapa tem as mesmas dimensões da entrada. Uma pontuação `1` indica similaridade máxima com a configuração usada, não prova igualdade RGBA exata. Pontuações negativas são possíveis; pontuações não são porcentagens. Não existe um limiar universal de qualidade aceitável.

Os dois algoritmos lançam `RangeError` se alguma dimensão efetiva da imagem depois da subamostragem for menor que `windowSize`.

## Validação

O SSIM.js rejeita objetos de imagem malformados, armazenamento que não seja de bytes, dimensões diferentes e buffers cujo comprimento difira de exatamente `width * height * 4`. As duas dimensões e a contagem de bytes RGBA precisam ser inteiros seguros positivos. Views de bytes de outro realm e views sobre buffers maiores são aceitas; o comprimento da view determina a contagem de pixels. A validação não copia os pixels da entrada.

Nomes de opção desconhecidos e valores de enum inválidos lançam `TypeError`. As opções numéricas precisam ser finitas: `k1` e `k2` são não negativas e não podem estourar as constantes de estabilidade elevadas ao quadrado; `windowSize` e `maxSize` são inteiros seguros positivos; `bitDepth` é um inteiro de 1 a 32. Um `maxSize: undefined` explícito mantém o padrão de subamostragem. Valores indefinidos nas outras opções numéricas são inválidos, em vez de sobrescrever os padrões em silêncio e propagar NaN.

Tipos malformados de objeto, dados ou enum produzem `TypeError`; dimensões, comprimentos e opções numéricas inválidas e janelas grandes demais produzem `RangeError`. As mensagens identificam a entrada ou a opção envolvida. Os arrays de entrada e o objeto de opções nunca são modificados. Constantes de estabilidade zero continuam disponíveis para uso de referência e UQI. Comparações degeneradas no Weber podem ter resultados indefinidos; o Gaussian usa a regra por partes dos autores.

Para reproduzir um resultado, registre a versão do pacote, os pixels decodificados, as dimensões, o algoritmo, a conversão para escala de cinza, a janela, as constantes de estabilidade, a profundidade de bits e as configurações de redimensionamento e subamostragem. Para medir tempo, meça várias comparações aquecidas no dispositivo de destino; o campo `performance` não é um benchmark portável.

Os dois algoritmos usam o tamanho de janela pedido, incluindo tamanhos pares.

Comparações do Weber com janelas grandes usam buffers de soma largos, então as somas não estouram inteiros de 32 bits. Veja as [notas de desempenho](Performance.md).

## Perfil de referência dos autores

Use `{ ssim: 'gaussian' }` para reproduzir a configuração de SSIM gaussiano dos autores. Isso seleciona `rgb2grayVersion: 'matlab'` e `downsample: 'wang'`, a menos que sejam sobrescritos explicitamente. O Weber mantém os seus próprios padrões de pré-processamento. Janelas gaussianas pares explícitas mantêm o tamanho pedido. Veja em [Fidelidade à referência](Reference-fidelity.md) o contrato numérico completo e o das pontuações publicadas.
