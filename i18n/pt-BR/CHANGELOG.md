<!-- i18n source=83cf28d2e2a5 -->

# Registro de alterações

A versão 5 traz o SSIM.js de volta à manutenção ativa com dois objetivos: reproduzir
com exatidão os resultados de referência dos autores e oferecer uma alternativa rápida
com os compromissos documentados com clareza.

## 5.0.1 — 2026-12-05

**Limpeza de algoritmos:** remove os três algoritmos legados. Gaussian e Weber
mantêm o comportamento melhorado da 5.0.0.

### Dois algoritmos, cada um com um propósito claro

- **Gaussian** continua sendo o padrão: use-o para fidelidade à referência SSIM dos autores.
- **Weber** continua sendo a alternativa rápida, com janelas de caixa densas: use `{ ssim: 'weber' }`.
- **Removidos `fast`, `original` e `bezkrovny`** da opção pública de algoritmo,
  dos tipos TypeScript, dos kernels distribuídos e do playground. Essas implementações
  históricas foram levadas para a 5.0.0 por engano. Esta versão corrige isso dentro da linha 5.x.

Passar um algoritmo removido agora lança `TypeError`. Escolha Gaussian ou Weber e
recalibre os limiares: os algoritmos não são intercambiáveis. As opções de
pré-processamento separadas `downsample: 'fast'`, `downsample: 'original'` e
`rgb2grayVersion: 'original'` continuam suportadas.

### Menor, sem mudar os algoritmos mantidos

- Gaussian e Weber mantêm as pontuações e os mapas locais da 5.0.0. Comparações exatas
  com o pacote 5.0.0 publicado cobrem 108 combinações de algoritmos,
  tamanhos de janela, modos de escala de cinza, subamostragem e saída de mapa.
- Remover os kernels sem uso reduz o núcleo ESM completo de **4.91 para
  3.92 KiB com gzip**. As duas entradas públicas continuam sem dependências em tempo de execução.
- As implementações históricas continuam fixadas como casos de teste de pesquisa usados só no desenvolvimento,
  para que as medições anteriores possam ser reproduzidas sem distribuir esses algoritmos.

### Documentação e playground

- Restauradas as imagens de comparação do README e encurtado o caminho para começar.
- O playground interativo vem primeiro no GitHub Pages, com um guia para desenvolvedores,
  uma introdução acessível e evidências mais aprofundadas de pesquisa e validação.
- O material útil da wiki foi migrado para o site; as páginas antigas da wiki apontam para
  as substitutas. Adicionado este registro de alterações para manter as mudanças de cada versão em um só lugar.

### Migração

**A partir da 5.0.0:** se você usa o Gaussian padrão ou seleciona Weber explicitamente,
esta correção não exige nenhuma mudança de código nem de limiar. As pontuações e os mapas deles
não mudam.

Se você selecionava `fast`, `original` ou `bezkrovny`, escolha explicitamente um dos
algoritmos suportados:

```js
// Before: a removed algorithm
ssim(before, after, { ssim: 'fast' })

// After: author-reference fidelity
ssim(before, after, { ssim: 'gaussian' })

// Or: the faster dense-box alternative
ssim(before, after, { ssim: 'weber' })
```

Os nomes removidos agora lançam `TypeError`; eles não são aliases. Execute de novo comparações
representativas e recalibre os limiares depois de trocar de algoritmo. Mantenha
`map: true` se você consome um mapa local.

As opções de pré-processamento `downsample: 'fast'`, `downsample: 'original'` e
`rgb2grayVersion: 'original'` continuam suportadas. Não renomeie essas opções.

### Mais informações

Consulte o [guia de migração](docs/Migration.md) e o [guia de algoritmos](docs/Algorithms.md).

## 5.0.0 — 2026-12-05

**Melhorias nos algoritmos e modernização.** Esta versão ainda suportava os
cinco nomes de algoritmo; a remoção das três seleções legadas aconteceu na 5.0.1.
O planejamento inicial chamava este trabalho de v4, mas o npm já tinha
a 4.0.0 e a 4.0.1, as duas publicadas em 27 de dezembro de 2019, então este trabalho saiu como v5.
O pacote 3.5.0 foi publicado depois, em 12 de outubro de 2020; os números de versão sozinhos
não descrevem essa ordem histórica de lançamento. Os antigos pacotes 4.x usavam `fast` como padrão
e não ofereciam o algoritmo Weber. Eles não têm relação com a modernização
chamada originalmente de “v4” na passagem do projeto.

### Fidelidade à referência e melhorias numéricas

- O **perfil Gaussian de referência dos autores passou a ser o padrão**, no lugar de Weber
  como seleção padrão. Corrigida a origem histórica da subamostragem com caixa par
  e adicionados coeficientes de escala de cinza compatíveis com o MATLAB no pipeline de referência.
- A filtragem gaussiana foi otimizada com filtragem simétrica e separável para janelas ímpares
  e um kernel direto para janelas pares, preservando o tamanho de janela pedido.
- Weber foi melhorado com buffers largos de momentos acumulados e pooling de linhas compensado.
  Somas em Float64 corrigem o overflow de inteiros de 32 bits com sinal em janelas grandes e preservam
  a quantização de momentos existente. Por exemplo, uma comparação de imagens constantes com uma
  janela de 182×182 agora retorna aproximadamente **0.801893**, em vez de **−0.000362**.
- O perfil de referência foi validado contra **1,167 pontuações LIVE/IVC publicadas**, com
  erro máximo da pontuação média de **8.17e-14**, e as correlações de postos dos autores
  com avaliações subjetivas foram reproduzidas. São resultados de validação específicos
  desses conjuntos de dados, não uma garantia de concordância humana para qualquer imagem ou aplicação.

### Mudanças de API e de plataforma

- Retorna **só a pontuação por padrão**; peça `{ map: true }` para obter um mapa SSIM local.
  Isso evita alocar um mapa completo quando só a pontuação média é necessária.
- Oferece ESM, CommonJS, declarações TypeScript e um build com global simples para o navegador.
  Os auxiliares de carregamento de imagens no navegador ficam na entrada separada `ssim.js/browser`.
- Exige **Node 22.14+** ou navegadores modernos. Removidos o carregamento AMD, as transformações
  para navegadores legados e os auxiliares internos privados.
- Valida as dimensões das imagens, os buffers de bytes RGBA e as opções antes do cálculo;
  entradas malformadas e valores não suportados produzem erros explícitos.
- As ferramentas obsoletas de build e de teste foram substituídas por um build moderno, testes nativos do Node,
  verificações em navegador e validação reproduzível de compatibilidade e de referência. Os
  lançamentos voltaram a sair pelo GitHub Actions com proveniência no npm.

**Atualização a partir da 3.x:** as pontuações padrão podem mudar. Selecione Weber explicitamente para usar
o pipeline padrão anterior e adicione `map: true` se você consome `ssim_map`.
As correções de overflow em janelas grandes e o arredondamento de ponto flutuante ainda exigem atenção
ao comparar resultados antigos. Leia o [guia de migração](docs/Migration.md).

O pacote 5.0.0 inicial ainda expunha cinco nomes de algoritmo. A remoção deles pertence
à **5.0.1**, acima; ela não fazia parte da API 5.0.0 publicada.

[Versão 5.0.0 publicada](https://github.com/obartra/ssim/releases/tag/v5.0.0)

### Migração

**A partir da 3.5.0 / 3.x:** a 5.0.0 melhora os algoritmos e moderniza a API.
Ela **não** remove `fast`, `original` nem `bezkrovny`; essas remoções pertencem à
5.0.1. Revise as mudanças a seguir ao adotar as melhorias da 5.0.0.
**A partir das versões históricas 4.0.0 / 4.0.1:** as mudanças de plataforma, de mapa e de entrada também valem,
mas siga as instruções específicas de algoritmo abaixo; esses pacotes tinham
um padrão diferente.

| Se a sua aplicação…                         | Mudança a fazer                                                                                                                                              |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Usa o algoritmo padrão da 3.x               | Escolha Gaussian para fidelidade à referência dos autores e recalibre os limiares, ou selecione Weber explicitamente para manter o pipeline padrão anterior. |
| Lê `result.ssim_map`                        | Passe `{ map: true }`; o padrão agora retorna só a pontuação e o tempo.                                                                                      |
| Seleciona `fast`, `original` ou `bezkrovny` | Siga as instruções da 5.0.1 acima ao instalar a versão v5 atual.                                                                                             |
| Roda em uma plataforma mais antiga          | Atualize para Node 22.14+ ou um navegador moderno. A saída ES2022 não suporta IE nem loaders AMD.                                                            |
| Importa auxiliares privados                 | Importe de `ssim.js` ou `ssim.js/browser`; `src/*` privado e imports profundos sem extensão não são suportados.                                              |

#### A partir das versões históricas 4.0.0 ou 4.0.1

Os dois pacotes de 2019 usavam `fast` como padrão e suportavam só `fast`, `original` e
`bezkrovny`. As três seleções foram mantidas na 5.0.0 e removidas na 5.0.1. Escolha
Gaussian (fidelidade à referência) ou Weber (velocidade com caixas densas) e recalibre os seus
limiares. Weber não é uma configuração de compatibilidade com o antigo padrão da 4.x.

```js
// After upgrading an old 4.x consumer that needs a local map:
const result = ssim(before, after, { ssim: 'gaussian', map: true })
```

Isso mantém os campos de pontuação e de mapa do resultado, não os valores numéricos do algoritmo antigo.
Os pontos de entrada e os padrões publicados da 4.0.0 e da 4.0.1 foram inspecionados para estas
orientações; não há garantia ampla de paridade numérica para essas versões.

#### Manter o pipeline e o mapa padrão da 3.x

```js
import { ssim } from 'ssim.js'

// Before: 3.x selected Weber and returned a map by default.
const previous = ssim(before, after)

// After: choose both explicitly in v5.
const result = ssim(before, after, { ssim: 'weber', map: true })
console.log(result.mssim, result.ssim_map.data)
```

Se você só precisa da média, omita `map: true`. Para adotar o perfil Gaussian
que reproduz a pesquisa, use `ssim(before, after)` e recalibre os limiares com as suas
próprias imagens. As pontuações de Gaussian e de Weber não são intercambiáveis.

#### Verificar entradas e imports

Passe dados RGBA decodificados em um `Uint8Array`, `Uint8ClampedArray` ou `Buffer` do Node,
com dimensões inteiras positivas e exatamente `width * height * 4` bytes.
Arrays simples, arquivos codificados usados como buffers de pixels, opções desconhecidas e valores
numéricos inválidos são rejeitados. As duas imagens precisam ter as mesmas dimensões, e
as duas dimensões depois da subamostragem precisam ser pelo menos `windowSize` (11 por padrão).

Os imports ESM e CommonJS continuam suportados:

```js
import { ssim } from 'ssim.js' // ESM
// const { ssim } = require('ssim.js') // CommonJS
```

Para tags script simples, `dist/ssim.web.js` expõe `ssim.ssim(...)` como global;
substitua o carregamento AMD por esse script ou por um import ESM. Os auxiliares de carregamento
de imagens no navegador estão disponíveis separadamente em `ssim.js/browser`.

#### Verificar de novo as suposições numéricas

Weber explícito preserva o pipeline padrão anterior, mas não promete
paridade bit a bit com todos os resultados da 3.x. Somas largas corrigem o overflow em janelas grandes
(por exemplo, uma comparação de imagens constantes de 182×182 passa de aproximadamente
−0.000362 para 0.801893), e o pooling otimizado pode mudar o arredondamento do último bit.
O novo padrão Gaussian também corrige o pré-processamento de referência e pode mudar
as pontuações de forma significativa. Valide os limiares em vez de supor que os valores antigos continuam valendo.

Para desenvolver no repositório, use `npm ci` em vez do Yarn Classic e os scripts atuais
de build e de teste. Os consumidores do pacote publicado continuam sem dependências em tempo de execução.
