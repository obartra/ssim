<!-- i18n source=eac0d124d350 LIBRARY_SPEED=b8d36ff53610 -->

# Velocidad frente a otras bibliotecas SSIM

SSIM.js se cronometra frente a las demás bibliotecas SSIM de JavaScript de uso extendido y frente a sus propias versiones anteriores. Todas las bibliotecas reciben los mismos píxeles decodificados y devuelven su puntuación SSIM media sobre ventanas de 11×11. La [página de inicio](https://obartra.github.io/ssim/#speed-section) dibuja estas cifras y repite la ejecución en tu navegador.

## Resultados

<!-- LIBRARY_SPEED:START -->

| Biblioteca                          | Tipo                            | Captura de pantalla de 1920×1080 | Foto de 1024×768 | Miniatura de 256×256 |
| ----------------------------------- | ------------------------------- | -------------------------------: | ---------------: | -------------------: |
| SSIM.js Weber                       | SSIM de caja                    |                             18.2 |             5.97 |                 1.03 |
| SSIM.js Gaussian                    | SSIM gaussiano                  |                             26.4 |             17.7 |                 4.58 |
| @blazediff/ssim Hitchhiker’s, media | SSIM por bloques                |                             67.5 |             22.0 |                 1.77 |
| image-ssim                          | SSIM por bloques                |                             92.9 |             13.9 |                0.938 |
| @blazediff/ssim Gaussian            | SSIM gaussiano                  |                              135 |             48.6 |                 10.7 |
| ssim.js 4.0.1                       | Versiones anteriores de SSIM.js |                              515 |              107 |                 21.9 |
| ssim.js 3.5.0                       | Versiones anteriores de SSIM.js |                              540 |              105 |                 13.8 |

Mediana en milisegundos de una comparación, de más rápida a más lenta en el primer par de imágenes. Registrado el 2026-12-05 en Node 22.23.5 sobre Intel Xeon Processor @ 2.30GHz. Versiones: ssim.js 5.0.1, @blazediff/ssim 2.0.0, image-ssim 0.2.0, ssim.js, versiones anteriores 3.5.0 y 4.0.1.

<!-- LIBRARY_SPEED:END -->

[Informe sin procesar](benchmarks/library-speed.json), con la puntuación de cada biblioteca en cada par de imágenes, los hashes de entrada y el número de muestras.

## Qué bibliotecas

Una biblioteca entra cuando npm registró al menos 1,000 descargas en una semana. En la semana del 28 de noviembre al 4 de diciembre de 2026:

| Paquete         | Descargas semanales | Incluida              |
| --------------- | ------------------: | --------------------- |
| image-ssim      |           7,728,846 | Sí                    |
| ssim.js         |           1,480,112 | Sí, con 3.5.0 y 4.0.1 |
| @blazediff/ssim |              51,553 | Sí, en sus dos modos  |
| @4bitlabs/ssim  |                  15 | No                    |
| ssim-ts         |                  11 | No                    |
| ssim-grey       |                   6 | No                    |

Dos tipos de herramienta quedan fuera, sea cual sea su uso:

- Herramientas de diferencia de píxeles como pixelmatch. Cuentan píxeles cambiados, que es otra tarea, así que sus tiempos no dicen nada sobre SSIM. El [estudio de aplicaciones](Applications.md) compara lo que detecta cada tipo de herramienta.
- Enlaces nativos y compilaciones de WebAssembly. Son código compilado con sus propios límites de instalación y de plataforma. Esta página compara JavaScript con JavaScript.

## Cómo leerlo

Las bibliotecas calculan tres tipos de SSIM.

| Tipo             | Ventanas                                                         | Filas                                      |
| ---------------- | ---------------------------------------------------------------- | ------------------------------------------ |
| SSIM gaussiano   | Ponderadas de 11×11, la configuración que publicaron los autores | SSIM.js Gaussian, @blazediff/ssim Gaussian |
| SSIM de caja     | Uniformes, en cada posición                                      | SSIM.js Weber                              |
| SSIM por bloques | Uniformes y sin solapamiento, así que muchas menos por imagen    | image-ssim, @blazediff/ssim Hitchhiker’s   |

- Cada fila es un SSIM medio sobre ventanas de 11×11. Las demás opciones se quedan en los valores por defecto de cada biblioteca. Los dos algoritmos de SSIM.js y @blazediff/ssim Gaussian reducen una imagen grande antes de puntuarla, como recomiendan los autores de SSIM. Las bibliotecas por bloques puntúan la resolución completa en bloques.
- El modo Hitchhiker’s de @blazediff/ssim agrega por variación por defecto: devuelve `1 - stddev/mean` de las puntuaciones locales, que es otro estadístico. Aquí se ejecuta con `covPooling: false`, su propia opción para una media simple, de modo que la comparación es equivalente. En las imágenes de los autores, su agregación por defecto sigue mejor las valoraciones humanas que su media: 0.931 frente a 0.928 en LIVE, y 0.844 frente a 0.808 en IVC. El [informe de precisión](benchmarks/library-accuracy.json) registra los dos ajustes.
- Un tiempo menor no hace intercambiables dos puntuaciones. Ventanas distintas dan números distintos. [Elegir un algoritmo](Algorithms.md) recoge el compromiso medido entre Gaussian y Weber.
- ssim.js 3.5.0 calcula lo que hoy es Weber y devuelve las mismas puntuaciones. ssim.js 4.0.1 calcula un Gaussian anterior cuyas puntuaciones difieren ligeramente de las actuales.

## Precisión

Las mismas bibliotecas, con los mismos ajustes, puntúan también los 1,167 pares de imágenes para los que los autores de SSIM publicaron resultados. `npm run benchmark:accuracy` registra a qué distancia queda cada una de las puntuaciones publicadas y lo bien que sigue cada una las valoraciones humanas en LIVE e IVC. La [página de inicio](https://obartra.github.io/ssim/#accuracy) dibuja la tabla, y el [informe sin procesar](benchmarks/library-accuracy.json) contiene todas las cifras. [Fidelidad a la referencia](Reference-fidelity.md) explica por qué SSIM.js Gaussian coincide.

## Método

- Entrada: píxeles RGBA decodificados que ya están en memoria, idénticos para todas las bibliotecas. Las importaciones, la decodificación de imágenes y el arranque del proceso quedan fuera del temporizador.
- Tres pares de imágenes, construidos con aritmética para que Node y todos los navegadores cronometren los mismos píxeles: una captura de pantalla de 1920×1080 con un control cambiado, una imagen de tipo foto de 1024×768 con todos los píxeles cambiados y una miniatura de 256×256 con todos los píxeles cambiados.
- Cada biblioteca se ejecuta en un proceso nuevo en cada ronda, y el orden rota entre rondas. Primero se calientan las llamadas y luego se muestrean en lotes de unos 8 ms. La cifra es la mediana de todas las muestras.
- Una máquina y tres pares de imágenes no describen todos los dispositivos ni todas las cargas de trabajo. Ejecútalo en el tuyo.

## Reproducir

```sh
npm ci
npm run build
npm ci --prefix benchmarks/libraries
npm run benchmark:libraries
```

Las versiones de las bibliotecas están fijadas en `benchmarks/libraries` y nunca se incluyen en el paquete de npm. Los pares de imágenes están en `demo/speed-fixtures.mjs` y los adaptadores en `demo/speed-adapters.mjs`. El sitio y este informe comparten los dos archivos.
