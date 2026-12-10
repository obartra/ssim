<!-- i18n source=964e03c8c6df -->

# Voz

O SSIM.js escreve do jeito que mede: com clareza, com o número ao lado e o limite declarado.

Esta página define essa voz. Ela vale para o site, o README, a descrição do pacote, os textos da interface e as mensagens de erro.

## Como o SSIM.js se descreve

Use estas frases exatamente como estão. Não as parafraseie de uma página para outra.

| Tamanho      | Frase                                                                                                                                                                                                                                                                                                          |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Slogan       | Structural image similarity for JavaScript                                                                                                                                                                                                                                                                     |
| Uma frase    | SSIM.js gives two images one similarity score and a map of where they differ.                                                                                                                                                                                                                                  |
| Um parágrafo | SSIM.js is a JavaScript library that measures structural similarity (SSIM) between two images. It returns one score and, on request, a map of where the images differ. It runs in Node.js and browsers with no runtime dependencies, and its default algorithm reproduces the authors’ 1,167 published scores. |

## De onde ela vem

Os grandes projetos de frontend de código aberto se apresentam todos do mesmo jeito: uma frase que diz o nome da coisa e para que ela serve.

| Projeto    | A frase dele                                      |
| ---------- | ------------------------------------------------- |
| React      | “The library for web and native user interfaces”  |
| Next.js    | “The React Framework for the Web”                 |
| Vite       | “The Build Tool for the Web”                      |
| Astro      | “The web framework for content-driven websites”   |
| TypeScript | “TypeScript is JavaScript with syntax for types.” |
| Biome      | “One toolchain for your web project”              |

Outros três hábitos se repetem nesses sites. Os títulos de seção são instruções para quem lê. Os botões dizem o nome da página que abrem. Uma afirmação sobre velocidade ou compatibilidade vem com a porcentagem ou com a máquina em que foi medida.

Alguns deles também se apoiam em adjetivos como “blazing” ou “versatile”. Uma biblioteca de medição não pode se dar a esse luxo, então o SSIM.js mantém a estrutura e troca os adjetivos por números.

## Regras

1. **Diga primeiro o que é.** Abra uma página com uma das frases acima ou com uma frase construída do mesmo jeito: a coisa e depois para que ela serve.
2. **Comece pelo verbo.** Diga a quem lê o que fazer ou o que acontece. Trate quem lê por “you”. O sujeito é o SSIM.js ou a própria coisa, nunca “we”.
3. **Escreva frases curtas e no presente.** Duas frases curtas são melhores que uma longa. Frases sem verbo ficam só nos títulos.
4. **Coloque o número ao lado.** Uma afirmação sobre tamanho, velocidade ou exatidão traz o número e as condições. Sem medição, não há afirmação. Evite estas palavras, a menos que haja um número ao lado: fast, faster, small, accurate, robust, simple, easy, just, carefully, very.
5. **Declare o limite ao lado da afirmação.** “A score is not a percentage.” “Agreement to floating-point precision, not a promise of bitwise identity.”
6. **Um nome para cada coisa.** Use o glossário abaixo.
7. **Os rótulos dizem o que acontece.** Verbo mais objeto, com maiúscula só no início: “Compare images”, “Load image”, “Read the guide”. Um erro diz como se recuperar.
8. **Descreva o que é, não o que foi.** Diga o que uma coisa faz agora. Versões anteriores e opções removidas ficam no registro de alterações, no guia de migração e no arquivo em `docs/history`. Há uma exceção, com números próprios: a comparação de velocidade mede ssim.js 3.5.0 e 4.0.1, para que quem lê possa avaliar a atualização.

## Glossário

| Escreva                           | Para                                                                                           | Não                                                 |
| --------------------------------- | ---------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| SSIM.js                           | A biblioteca                                                                                   | “ssim.js” no texto corrido, “the tool”              |
| SSIM                              | A métrica. Escreva “structural similarity” na primeira menção em cada página                   | “SSIM index”                                        |
| score                             | O resultado. “Mean SSIM” na primeira menção; `mssim` no código                                 | “rating”, “percentage”                              |
| similarity map                    | As pontuações por janela; `ssim_map` no código                                                 | “heatmap”, “local map”, “numeric map”               |
| algorithm                         | Gaussian ou Weber. “Profile” só em páginas de referência, para um algoritmo mais seus padrões  | “mode”, “variant”                                   |
| playground                        | A comparação ao vivo, na página própria dela                                                   | “demo”                                              |
| explorer                          | Os quadros da página inicial que compartilham o mesmo erro por pixel                           | “widget”, “visualizer”                              |
| the authors                       | Wang, Bovik, Sheikh e Simoncelli; “the authors’ reference” para o código e as pontuações deles | “upstream”, “the original”                          |
| reference image, comparison image | As duas entradas                                                                               | “first”, “second”                                   |
| Guide, Research                   | As duas seções do site                                                                         | “Developer guide”, “Evidence”, “Research & results” |

## Mecânica

- Maiúscula só no início em títulos e botões.
- Algarismos para tudo o que é medido ou contado: 1,167 scores, 27 samples, 3 rounds.
- Dimensões ficam juntas: 11×11 windows, a 256×256 image. A multiplicação leva espaços: 8.17 × 10<sup>−14</sup>.
- Um espaço entre o número e a unidade: 3.92 KiB, 12 ms.
- Aspas e apóstrofos curvos no texto corrido. Aspas retas no código.
- Nada de pontos de exclamação.
- O texto de um link diz o nome do destino: “Read the research”, não “learn more”.

## Antes e depois

| Antes                                                                         | Depois                                                                                             | Regra |
| ----------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- | ----- |
| We reproduce the authors’ published scores.                                   | SSIM.js reproduces the authors’ 1,167 published scores.                                            | 2, 4  |
| Weber is the faster dense-box alternative.                                    | Weber takes 35% of Gaussian’s time. Its scores differ from the published ones by 0.024 on average. | 4     |
| Dense box windows; the previous default pipeline.                             | Uniform windows computed from rolling sums.                                                        | 8     |
| Images must have matching dimensions. This demo does not resize or crop them. | Load two images with the same dimensions. The playground does not resize or crop.                  | 6, 7  |
| Small library. Carefully checked.                                             | Small library. Checked against the published scores.                                               | 4     |
| Explore the research                                                          | Read the research                                                                                  | 7     |
