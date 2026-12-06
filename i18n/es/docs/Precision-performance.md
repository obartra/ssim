<!-- i18n source=1d50923b9340 -->

# Exploración de precisión y rendimiento

Registrado el 2026-11-29T21:27:51.870Z. Este es un estudio de investigación congelado, medido contra la línea base de mapa completo del commit `804eb56` (paquete `ed1d0fa3`). El estudio completo se conserva en la rama local `research/precision-study`. Un cambio posterior hace que los mapas públicos sean opcionales; estos tiempos siguen limitados a la línea base de mapa completo registrada.

En este equipo, la configuración exacta con mapa de números ordinarios que mejor resultado obtiene en las mediciones es **wasm-indexed64** (1.00–2.28× en los siete casos de prueba). Esta clasificación usa la media geométrica de las aceleraciones por caso de prueba y no es una garantía universal de rendimiento. Los mapas tipados propios, la salida de solo puntuación y las referencias fijas son contratos distintos, descritos más abajo. Todas las variantes exactas conservan la precisión actual frente a los valores publicados por los autores; las ganancias demostradas con resultados exactos no requieren aproximaciones.

## Qué se probó

25 configuraciones sobre siete casos de prueba de comparación existentes, con 3 procesos de Node aislados por configuración y orden de procesos rotatorio. Cada proceso hace ocho calentamientos y doce muestras agrupadas por caso de prueba; las medianas combinan las 36 muestras. Los hashes de entrada, las muestras sin procesar, los tiempos de preparación y de primera llamada y las huellas del código fuente se conservan en los [datos de tiempos](../benchmarks/precision/results/timing.json). Se incluyen las comprobaciones de entrada y opciones del perfil fijo, la preparación, el filtrado, la agregación y la salida propia. Se excluyen las importaciones, la decodificación de entradas y la lectura de archivos. Las filas con referencia en caché y con entradas residentes hacen menos trabajo por llamada por un diseño explícito de la API; no son comparaciones directas con una llamada aislada.

La exactitud usa los 1167 registros LIVE/IVC publicados por los autores, más 20 pares sintéticos planos, casi planos, de impulso y de inversión de contraste, y 7 pares de las mediciones, incluido el escalado por factor 3, con comprobación de los mapas completos y de la mutación de entradas. El valor por defecto actual de JavaScript, congelado, sirve de oráculo para los mapas; los valores publicados independientes sirven de oráculo para la puntuación media. Las 16,777,216 combinaciones de bytes RGB también se comprobaron por separado para verificar la concordancia exacta de la LUT y del redondeo. Consulta los [datos de exactitud](../benchmarks/precision/results/accuracy.json) y las opciones de compilación registradas.

Son prototipos con los valores por defecto fijos: ventana gaussiana de 11 píxeles, sigma 1.5, constantes por defecto, gris de MATLAB y escalado de Wang. No implementan el contrato público completo de opciones y errores. Cualquier integración pública necesita gestionar el retorno a la implementación general y las opciones personalizadas, además de más comprobaciones de compatibilidad.

## Impacto y precisión

Una velocidad superior a 1× indica más rapidez. Los límites de abajo son máximos observados en los datos evaluados, no garantías universales de error.

| Experimento           | Velocidad en caliente frente a la línea base de mapa completo del estudio | Mayor desviación de la media | Mayor desviación del mapa local | Salida / carga de trabajo            |
| --------------------- | ------------------------------------------------------------------------: | ---------------------------: | ------------------------------: | ------------------------------------ |
| baseline              |                                                                1.00–1.00× |                            0 |                               0 | mapa numérico nuevo                  |
| fused-prepare         |                                                                0.79–1.03× |                            0 |                               0 | mapa numérico nuevo                  |
| unrolled11            |                                                                0.88–1.10× |                            0 |                               0 | mapa numérico nuevo                  |
| combined              |                                                                0.83–1.15× |                            0 |                               0 | mapa numérico nuevo                  |
| workspace             |                                                                0.85–1.17× |                            0 |                               0 | mapa numérico nuevo                  |
| score-only            |                                                                0.88–1.15× |                            0 |                               — | solo puntuación                      |
| typed-map             |                                                                0.89–1.18× |                            0 |                               0 | mapa Float64 nuevo                   |
| mixed-rows            |                                                                0.88–1.10× |                      1.02e-5 |                         9.43e-5 | mapa numérico nuevo                  |
| mixed-inputs          |                                                                0.88–1.16× |                     4.30e-10 |                         1.06e-7 | mapa numérico nuevo                  |
| mixed-both            |                                                                0.88–1.14× |                      1.02e-5 |                         9.43e-5 | mapa numérico nuevo                  |
| truncated9            |                                                                0.92–1.39× |                      2.47e-2 |                         3.54e-1 | mapa numérico nuevo                  |
| cached-reference      |                                                                1.51–2.15× |                            0 |                               0 | referencia fija, mapa nuevo          |
| cached-score          |                                                                1.58–2.37× |                            0 |                               — | referencia fija, solo puntuación     |
| wasm-scalar64         |                                                                0.85–1.24× |                            0 |                               0 | mapa numérico nuevo                  |
| wasm-simd64           |                                                                0.90–1.52× |                            0 |                               0 | mapa numérico nuevo                  |
| wasm-indexed64        |                                                                1.00–2.28× |                            0 |                               0 | mapa numérico nuevo                  |
| wasm-score64          |                                                                1.06–2.58× |                            0 |                               — | solo puntuación                      |
| wasm-typed64          |                                                                1.03–2.37× |                            0 |                               0 | mapa Float64 nuevo                   |
| wasm-resident64       |                                                                0.97–1.55× |                            0 |                               0 | entradas WASM residentes, mapa nuevo |
| wasm-simd32           |                                                                0.92–1.68× |                      1.97e-5 |                         5.43e-4 | mapa numérico nuevo                  |
| wasm-score32          |                                                                1.10–3.51× |                      1.97e-5 |                               — | solo puntuación                      |
| wasm-cached64         |                                                                1.67–2.28× |                            0 |                               0 | referencia fija, mapa numérico nuevo |
| wasm-cached-indexed64 |                                                                1.95–3.59× |                            0 |                               0 | referencia fija, mapa numérico nuevo |
| wasm-cached-typed64   |                                                                1.99–3.58× |                            0 |                               0 | referencia fija, mapa Float64 nuevo  |
| wasm-cached-score64   |                                                                1.99–4.11× |                            0 |                               — | referencia fija, solo puntuación     |

Todas las configuraciones exactas (baseline, fused-prepare, unrolled11, combined, workspace, score-only, typed-map, cached-reference, cached-score, wasm-scalar64, wasm-simd64, wasm-indexed64, wasm-score64, wasm-typed64, wasm-resident64, wasm-cached64, wasm-cached-indexed64, wasm-cached-typed64, wasm-cached-score64) produjeron puntuaciones medias idénticas bit a bit, y también todos los valores de mapa disponibles, en los pares evaluados. Su error máximo frente a los valores publicados por los autores es 8.17e-14, heredado de la implementación actual. Las filas de solo puntuación no pueden demostrar la igualdad de mapas porque no devuelven ningún mapa.

Los datos separan varias decisiones numéricas: mixed-inputs guarda en Float32 las muestras fraccionarias submuestreadas; mixed-rows redondea las filas de momentos horizontales; mixed-both hace ambas cosas. SIMD32 usa Float32 para las muestras preparadas, los pesos, los momentos y la aritmética local, con acumulación de la media en Float64. Truncated9 renormaliza nueve coeficientes y mantiene los centros de ventana y la geometría de salida originales de 11, así que sus diferencias reflejan cambios de soporte y no posiciones de salida adicionales.

## Tiempos absolutos en caliente

| Experimento           | Ruido 256×256 | Interfaz 1024×768 | Interfaz 1080p |
| --------------------- | ------------: | ----------------: | -------------: |
| baseline              |       4.57 ms |          12.33 ms |       25.61 ms |
| fused-prepare         |       4.44 ms |          14.10 ms |       29.16 ms |
| unrolled11            |       4.57 ms |          13.03 ms |       25.77 ms |
| combined              |       4.43 ms |          14.81 ms |       28.87 ms |
| workspace             |       4.28 ms |          13.80 ms |       30.11 ms |
| score-only            |       4.31 ms |          13.92 ms |       29.19 ms |
| typed-map             |       4.28 ms |          13.58 ms |       28.68 ms |
| mixed-rows            |       4.28 ms |          13.98 ms |       29.02 ms |
| mixed-inputs          |       4.46 ms |          13.98 ms |       29.16 ms |
| mixed-both            |       4.30 ms |          13.99 ms |       28.68 ms |
| truncated9            |       3.30 ms |          12.57 ms |       27.97 ms |
| cached-reference      |       2.42 ms |           7.35 ms |       14.95 ms |
| cached-score          |       2.12 ms |           6.95 ms |       13.96 ms |
| wasm-scalar64         |       4.46 ms |          13.22 ms |       30.10 ms |
| wasm-simd64           |       3.47 ms |          11.96 ms |       28.31 ms |
| wasm-indexed64        |       2.13 ms |          10.03 ms |       25.61 ms |
| wasm-score64          |       1.77 ms |           9.76 ms |       24.23 ms |
| wasm-typed64          |       1.92 ms |           9.62 ms |       24.75 ms |
| wasm-resident64       |       3.52 ms |          11.69 ms |       26.53 ms |
| wasm-simd32           |       3.00 ms |          11.49 ms |       27.81 ms |
| wasm-score32          |       1.30 ms |           8.83 ms |       23.19 ms |
| wasm-cached64         |       2.71 ms |           7.09 ms |       15.36 ms |
| wasm-cached-indexed64 |       1.40 ms |           5.52 ms |       13.14 ms |
| wasm-cached-typed64   |       1.28 ms |           5.17 ms |       12.84 ms |
| wasm-cached-score64   |       1.11 ms |           5.08 ms |       12.89 ms |

![Alternativas medidas con resultado exacto y distintos contratos de propiedad y reutilización](assets/precision-speed.svg)

La línea base se vuelve a medir en este experimento; no dividas tiempos de estudios anteriores para afirmar aceleraciones de antes y después. La carga del equipo compartido, la recolección de basura y el comportamiento del JIT afectan a los resultados.

## Cómo se combinan los cambios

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

- **combined** = preparación MATLAB/caja fusionada + filtrado de 11 coeficientes desenrollado estáticamente + acumulación de la media durante la creación del mapa.
- **workspace** añade búferes reutilizables para la imagen preparada y los momentos, y sigue devolviendo un array de números nuevo. **typed-map** añade un Float64Array nuevo y propio; **score-only** omite el mapa devuelto. La reutilización de búferes nunca permite sobrescribir un resultado devuelto antes.
- **cached-reference** guarda además las muestras de referencia preparadas, inmutables, y sus dos momentos filtrados. Cada comparación sigue preparando la imagen nueva y recalculando sus tres momentos variables. **cached-score** combina eso con la salida de solo puntuación. La preparación de la referencia y el almacenamiento de la caché se informan por separado.
- **wasm-simd64** combina una instancia persistente, memoria lineal reutilizable, preparación fusionada y SIMD Float64 explícito de dos carriles. Se miden ambas copias RGBA y la conversión a un array de números de JavaScript propio. **wasm-typed64** copia en cambio a un Float64Array propio; **wasm-score64** devuelve solo el escalar.
- **wasm-indexed64** conserva la salida ordinaria como array de números, pero usa lectura indexada en lugar de la conversión con Array.from basada en iteradores. **wasm-cached-indexed64** añade la caché de la referencia. Este cambio de adaptador conserva el cálculo matemático y el tipo de salida.
- **wasm-cached64**, **wasm-cached-typed64** y **wasm-cached-score64** añaden la caché de la referencia preparada y sus dos momentos a la implementación real con SIMD Float64. Sus ganancias combinadas se miden directamente; no multipliques los factores de aceleración individuales.
- **wasm-resident64** elimina las copias RGBA repetidas para búferes de entrada ya residentes y sin cambios. Es un diagnóstico para un contrato de entrada distinto, no para la API ordinaria con búferes del llamador.

El JavaScript con caché usa aproximadamente un plano de referencia Float64 preparado más dos planos Float64 filtrados, además del espacio de trabajo temporal. La memoria WASM contiene copias de las entradas, muestras preparadas, memoria auxiliar, cachés opcionales y la salida; crece por páginas y se mantiene en su máximo alcanzado. Esto cambia presión de asignación y de recolección de basura por memoria retenida. La concurrencia asíncrona y las referencias que cambian requieren contextos independientes o una invalidación explícita.

## Cuando solo importa la puntuación final

La dirección preferida por el usuario es priorizar la puntuación media y hacer opcional la salida auxiliar. Las rutas exactas de solo puntuación evalúan las mismas ventanas locales y agregan en el mismo orden; no muestrean menos ventanas ni aproximan SSIM. Omitir el mapa evita asignar, escribir y copiar su salida. El prototipo sigue necesitando búferes auxiliares de momentos para calcular la puntuación.

| Configuración de solo puntuación | Ruido 256×256 | Interfaz 1080p | Mayor desviación de la media |
| -------------------------------- | ------------: | -------------: | ---------------------------: |
| score-only                       |       4.31 ms |       29.19 ms |                            0 |
| cached-score                     |       2.12 ms |       13.96 ms |                            0 |
| wasm-score64                     |       1.77 ms |       24.23 ms |                            0 |
| wasm-cached-score64              |       1.11 ms |       12.89 ms |                            0 |
| wasm-score32                     |       1.30 ms |       23.19 ms |                      1.97e-5 |

Mantener el objeto de resultado conocido con `mssim` y hacer opcional `ssim_map` puede preservar a quienes consumen la puntuación. Cambiar el envoltorio del resultado escalar o quitar un pequeño campo de tiempo difícilmente aporta las ganancias asociadas a eliminar un mapa grande. La generación del mapa debería seguir disponible para diagnóstico y para la validación interna con mapa completo. El prototipo de JavaScript de solo puntuación también combina un preparador y un filtro distintos y empeora en algunos casos de prueba; sus cifras no aíslan el coste de omitir solo el mapa. Las filas SIMD emparejadas de mapa completo frente a solo puntuación muestran la compensación real de la implementación combinada. Esta investigación no cambia ninguna API pública ni ningún valor por defecto.

## Inicialización y tamaño

| Configuración WASM | Bytes sin comprimir | Bytes con gzip | Mediana de preparación del primer caso | Mediana de la primera llamada |
| ------------------ | ------------------: | -------------: | -------------------------------------: | ----------------------------: |
| wasm-scalar64      |                5113 |           2154 |                                1.22 ms |                       1.31 ms |
| wasm-simd64        |                5683 |           2672 |                                1.27 ms |                       1.32 ms |
| wasm-simd32        |                9448 |           4071 |                                1.64 ms |                       1.60 ms |
| wasm-cached64      |               11788 |           5447 |                                2.12 ms |                       4.53 ms |

La compilación e instanciación de WASM y la preparación de la caché quedan fuera de los tiempos en caliente y se registran por separado. La primera llamada incluye el crecimiento inicial de la memoria auxiliar. No se miden la obtención de archivos de entrada ni la transferencia por red. Unas pocas comparaciones aisladas y diminutas pueden no amortizar estos costes. El compilador es Clang 19.1.7, sin fast-math y con la contracción de coma flotante desactivada; la vectorización escalar está desactivada para el control escalar. Los prototipos WASM opcionales no están en el paquete de npm para consumidores.

## Comprobaciones y tiempos en navegadores

| Motor                 | Experimento           | Rango de velocidad frente a la línea base del motor | Mayor desviación del mapa sintético |
| --------------------- | --------------------- | --------------------------------------------------: | ----------------------------------: |
| chromium 159.0.8154.6 | workspace             |                                          0.98–1.01× |                                   0 |
| chromium 159.0.8154.6 | typed-map             |                                          0.92–0.99× |                                   0 |
| chromium 159.0.8154.6 | cached-reference      |                                          1.54–1.73× |                                   0 |
| chromium 159.0.8154.6 | wasm-simd64           |                                          1.46–1.58× |                                   0 |
| chromium 159.0.8154.6 | wasm-indexed64        |                                          1.87–2.30× |                                   0 |
| chromium 159.0.8154.6 | wasm-typed64          |                                          1.97–2.25× |                                   0 |
| chromium 159.0.8154.6 | wasm-score64          |                                          2.05–2.42× |                                   0 |
| chromium 159.0.8154.6 | wasm-cached-typed64   |                                          3.39–3.45× |                                   0 |
| chromium 159.0.8154.6 | wasm-cached-indexed64 |                                          3.50–3.69× |                                   0 |
| chromium 159.0.8154.6 | wasm-cached-score64   |                                          3.75–4.04× |                                   0 |
| firefox 159.0         | workspace             |                                          1.00–1.33× |                                   0 |
| firefox 159.0         | typed-map             |                                          1.14–1.50× |                                   0 |
| firefox 159.0         | cached-reference      |                                          1.60–2.00× |                                   0 |
| firefox 159.0         | wasm-simd64           |                                          1.78–2.00× |                                   0 |
| firefox 159.0         | wasm-indexed64        |                                          1.81–2.48× |                                   0 |
| firefox 159.0         | wasm-typed64          |                                          2.67–3.00× |                                   0 |
| firefox 159.0         | wasm-score64          |                                          2.67–3.43× |                                   0 |
| firefox 159.0         | wasm-cached-typed64   |                                          3.84–4.57× |                                   0 |
| firefox 159.0         | wasm-cached-indexed64 |                                          4.00–4.80× |                                   0 |
| firefox 159.0         | wasm-cached-score64   |                                          4.57–5.65× |                                   0 |
| webkit 27.2           | workspace             |                                          1.50–2.10× |                                   0 |
| webkit 27.2           | typed-map             |                                          1.41–2.10× |                                   0 |
| webkit 27.2           | cached-reference      |                                          2.25–4.00× |                                   0 |
| webkit 27.2           | wasm-simd64           |                                          1.00–1.75× |                                   0 |
| webkit 27.2           | wasm-indexed64        |                                          1.33–2.10× |                                   0 |
| webkit 27.2           | wasm-typed64          |                                          1.20–2.00× |                                   0 |
| webkit 27.2           | wasm-score64          |                                          1.50–2.00× |                                   0 |
| webkit 27.2           | wasm-cached-typed64   |                                          2.00–3.50× |                                   0 |
| webkit 27.2           | wasm-cached-indexed64 |                                          2.00–3.50× |                                   0 |
| webkit 27.2           | wasm-cached-score64   |                                          2.40–3.50× |                                   0 |

Las mediciones en navegadores usan tres rondas rotadas, ocho calentamientos y doce muestras agrupadas por ronda (objetivo de 8 ms, como máximo 32 llamadas por muestra), con una página nueva por implementación y ronda, sobre imágenes sintéticas de tamaño 64, 256 y 513. Los casos muy pequeños, sensibles a la resolución del temporizador, se conservan en los datos sin procesar y se excluyen de la tabla de rangos de velocidad. La exactitud en Node cubre todo el corpus de los autores; las comprobaciones en navegadores cubren los casos sintéticos indicados, no el corpus completo ni Safari real. Son pruebas del núcleo de la biblioteca, no una revisión visual de la demostración.

## Recomendación

Prioriza las variantes exactas medidas para la API ordinaria. Los contextos reutilizables, la caché de una referencia fija, los mapas tipados y las llamadas de solo puntuación son decisiones de ergonomía y de API distintas, con costes de propiedad y de preparación diferentes. SIMD Float64 puede evaluarse como un recurso opcional con un retorno síncrono a JavaScript. Las variantes aproximadas necesitan tolerancias explícitas para el error de la media y del mapa, y una revisión de umbrales en cada aplicación; la exactitud media o la velocidad por sí solas no bastan. Mantén el valor por defecto fiel a los autores libre de cambios silenciosos de soporte o de precisión.

## Reproducir

Desde una copia del código fuente, con la línea base compilada y las dependencias de desarrollo existentes:

```sh
node benchmarks/precision/check.mjs
node benchmarks/precision/accuracy.mjs
node benchmarks/precision/benchmark.mjs
PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS=1 SSIM_WEBKIT_EXECUTABLE=/tmp/ssim-webkit-launch node benchmarks/precision/browser.mjs
node scripts/report-precision.mjs
```

Las variables del envoltorio de WebKit solo sirven para este equipo; los entornos habituales usan los motores de Playwright instalados. Regenerar los núcleos o recompilar WASM cambia las huellas del código fuente y exige nuevas validaciones y mediciones. Usa `generate.mjs` y `build-wasm.mjs`, con `SSIM_CLANG` y `SSIM_WASM_LD` apuntando a una cadena de herramientas Clang/wasm-ld; no hace falta ninguna instalación en el sistema ni ninguna dependencia de producción. Todo el trabajo es local; no se subió ni se publicó nada.
