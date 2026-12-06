<!-- i18n source=964e03c8c6df -->

# Voz

SSIM.js escribe como mide: con claridad, con la cifra al lado y el límite indicado.

Esta página define esa voz. Se aplica al sitio, al README, a la descripción del paquete, al texto de la interfaz y a los mensajes de error.

## Cómo se describe SSIM.js

Usa estas líneas tal como están escritas. No las parafrasees de una página a otra.

| Longitud    | Línea                                                                                                                                                                                                                                                                                                          |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Eslogan     | Structural image similarity for JavaScript                                                                                                                                                                                                                                                                     |
| Una oración | SSIM.js gives two images one similarity score and a map of where they differ.                                                                                                                                                                                                                                  |
| Un párrafo  | SSIM.js is a JavaScript library that measures structural similarity (SSIM) between two images. It returns one score and, on request, a map of where the images differ. It runs in Node.js and browsers with no runtime dependencies, and its default algorithm reproduces the authors’ 1,167 published scores. |

## De dónde viene

Los grandes proyectos frontend de código abierto se presentan todos de la misma forma: una línea que nombra la cosa y para qué sirve.

| Proyecto   | Su propia línea                                   |
| ---------- | ------------------------------------------------- |
| React      | “The library for web and native user interfaces”  |
| Next.js    | “The React Framework for the Web”                 |
| Vite       | “The Build Tool for the Web”                      |
| Astro      | “The web framework for content-driven websites”   |
| TypeScript | “TypeScript is JavaScript with syntax for types.” |
| Biome      | “One toolchain for your web project”              |

En esos sitios se repiten tres costumbres más. Los títulos de sección son instrucciones para quien lee. Los botones nombran la página que abren. Una afirmación sobre velocidad o compatibilidad viene con su porcentaje o con la máquina en la que se midió.

Algunos de ellos también se apoyan en adjetivos como “blazing” o “versatile”. Una biblioteca de medición no puede permitírselo, así que SSIM.js conserva la estructura y sustituye los adjetivos por cifras.

## Reglas

1. **Di primero qué es.** Abre una página con una de las líneas de arriba, o con una oración construida igual: la cosa y luego para qué sirve.
2. **Empieza por el verbo.** Di a quien lee qué hacer o qué ocurre. Dirígete a quien lee como “you”. El sujeto es SSIM.js o la cosa misma, nunca “we”.
3. **Escribe oraciones cortas y en presente.** Dos oraciones cortas son mejores que una larga. Las frases sin verbo solo van en los títulos.
4. **Pon la cifra al lado.** Una afirmación sobre tamaño, velocidad o exactitud lleva su cifra y sus condiciones. Sin medición, no hay afirmación. Evita estas palabras salvo que haya una cifra al lado: fast, faster, small, accurate, robust, simple, easy, just, carefully, very.
5. **Indica el límite junto a la afirmación.** “A score is not a percentage.” “Agreement to floating-point precision, not a promise of bitwise identity.”
6. **Un nombre para cada cosa.** Usa el glosario de abajo.
7. **Las etiquetas dicen qué ocurre.** Verbo más objeto, con mayúscula solo al inicio: “Compare images”, “Load image”, “Read the guide”. Un error dice cómo recuperarse.
8. **Describe lo que es, no lo que fue.** Di qué hace algo ahora. Las versiones anteriores y las opciones eliminadas van en el registro de cambios, la guía de migración y el archivo de `docs/history`. Hay una excepción, con sus propias cifras: la comparación de velocidad mide ssim.js 3.5.0 y 4.0.1, para que quien lee pueda valorar la actualización.

## Glosario

| Escribe                           | Para                                                                                                     | No                                                  |
| --------------------------------- | -------------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| SSIM.js                           | La biblioteca                                                                                            | “ssim.js” en la prosa, “the tool”                   |
| SSIM                              | La métrica. Escribe “structural similarity” la primera vez que aparece en una página                     | “SSIM index”                                        |
| score                             | El resultado. “Mean SSIM” la primera vez que aparece; `mssim` en el código                               | “rating”, “percentage”                              |
| similarity map                    | Las puntuaciones por ventana; `ssim_map` en el código                                                    | “heatmap”, “local map”, “numeric map”               |
| algorithm                         | Gaussian o Weber. “Profile” solo en páginas de referencia, para un algoritmo más sus valores por defecto | “mode”, “variant”                                   |
| playground                        | La comparación en vivo, en su propia página                                                              | “demo”                                              |
| explorer                          | Los recuadros de la página de inicio que comparten un mismo error por píxel                              | “widget”, “visualizer”                              |
| the authors                       | Wang, Bovik, Sheikh y Simoncelli; “the authors’ reference” para su código y sus puntuaciones             | “upstream”, “the original”                          |
| reference image, comparison image | Las dos entradas                                                                                         | “first”, “second”                                   |
| Guide, Research                   | Las dos secciones del sitio                                                                              | “Developer guide”, “Evidence”, “Research & results” |

## Mecánica

- Mayúscula solo al inicio en títulos y botones.
- Números en cifras para todo lo que se mide o se cuenta: 1,167 scores, 27 samples, 3 rounds.
- Las dimensiones se escriben juntas: 11×11 windows, a 256×256 image. La multiplicación lleva espacios: 8.17 × 10<sup>−14</sup>.
- Un espacio entre el número y su unidad: 3.92 KiB, 12 ms.
- Comillas y apóstrofos tipográficos en la prosa. Comillas rectas en el código.
- Sin signos de exclamación.
- El texto de un enlace nombra su destino: “Read the research”, no “learn more”.

## Antes y después

| Antes                                                                         | Después                                                                                            | Regla |
| ----------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- | ----- |
| We reproduce the authors’ published scores.                                   | SSIM.js reproduces the authors’ 1,167 published scores.                                            | 2, 4  |
| Weber is the faster dense-box alternative.                                    | Weber takes 35% of Gaussian’s time. Its scores differ from the published ones by 0.024 on average. | 4     |
| Dense box windows; the previous default pipeline.                             | Uniform windows computed from rolling sums.                                                        | 8     |
| Images must have matching dimensions. This demo does not resize or crop them. | Load two images with the same dimensions. The playground does not resize or crop.                  | 6, 7  |
| Small library. Carefully checked.                                             | Small library. Checked against the published scores.                                               | 4     |
| Explore the research                                                          | Read the research                                                                                  | 7     |
