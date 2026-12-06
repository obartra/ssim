<!-- i18n source=28757c556848 -->

# Comparación con Rust usando imágenes que cambian

Medido el 2026-11-29T22:17:59.913Z en un AMD EPYC 9V74 80-Core Processor, v24.22.3, linux/x64. Son mediciones propias del proyecto sobre la API de @blazediff/ssim-native@6.2.1 y de las implementaciones actuales de SSIM.js (JavaScript y las exactas de investigación), no cifras copiadas de los autores de la biblioteca. Se requiere el binding nativo de Rust fijado; su hash binario queda registrado.

## Caso principal: cambian las dos imágenes

Cada llamada rota a otro de ocho pares predecodificados y asignados de forma independiente. Dentro de cada par, se aplica el mismo desplazamiento de color a las dos entradas originales, de modo que se conservan sus diferencias originales de edición local y compresión. El contenido de cada par difiere del siguiente. El conjunto de 1080p ocupa unos 126 MiB. Es un conjunto de trabajo rotatorio y finito, no un flujo infinito de imágenes únicas ni una garantía de cachés de hardware en frío.

Las variantes con contexto de referencia reconstruyen la preparación de la referencia y dos campos de momentos gaussianos **dentro de la llamada medida** cada vez que cambia la referencia. No se puede usar ninguna puntuación guardada ni estadísticas de una referencia anterior para el par nuevo.

| Carga de trabajo | JS actual | JS con contexto de referencia | SIMD exacto | SIMD exacto con contexto de referencia | Rust Gaussian |
| ---------------- | --------: | ----------------------------: | ----------: | -------------------------------------: | ------------: |
| tiny-ui          |   0.24 ms |                       0.24 ms |     0.11 ms |                                0.14 ms |       0.05 ms |
| noise-256        |   4.27 ms |                       3.91 ms |     1.87 ms |                                2.46 ms |       0.78 ms |
| photo-jpeg       |  11.86 ms |                      10.90 ms |     5.87 ms |                                6.66 ms |       1.81 ms |
| ui-1024          |  11.76 ms |                      13.41 ms |     9.69 ms |                               10.49 ms |       2.86 ms |
| noise-1024       |  15.53 ms |                      13.36 ms |     9.74 ms |                               10.66 ms |       2.83 ms |
| identical-1024   |  15.12 ms |                      13.60 ms |     9.68 ms |                               10.54 ms |       2.73 ms |
| ui-1080p         |  24.43 ms |                      28.37 ms |    24.09 ms |                               26.77 ms |       8.52 ms |

El SIMD exacto sin caché gana en 0/7 casos de prueba frente a Rust (2.07–3.55× la latencia de Rust). La versión con contexto de referencia, con su coste de reconstrucción, gana en 0/7 (2.67–3.86× la latencia de Rust). Una ganancia con referencia en caché obtenida en otra carga de trabajo no es una aceleración universal para pares nuevos arbitrarios.

## Flujo de trabajo aparte: referencia estable, comparación que cambia

La referencia original permanece fija; cada imagen de comparación tiene una pequeña edición local distinta. Las implementaciones con caché poseen las muestras de referencia preparadas y dos campos filtrados. Aun así, preparan la comparación nueva y recalculan sus tres campos variables en cada llamada. La construcción única de la referencia se excluye del tiempo en caliente y se registra en las muestras de preparación sin procesar. La API pública de Rust usada aquí no expone un contexto equivalente de referencia preparada, así que se llama a su API normal cada vez.

| Carga de trabajo | JS actual | JS con contexto de referencia | SIMD exacto | SIMD exacto con contexto de referencia | Rust Gaussian |
| ---------------- | --------: | ----------------------------: | ----------: | -------------------------------------: | ------------: |
| tiny-ui          |   0.22 ms |                       0.12 ms |     0.10 ms |                                0.07 ms |       0.05 ms |
| noise-256        |   4.16 ms |                       2.69 ms |     1.73 ms |                                1.11 ms |       0.77 ms |
| photo-jpeg       |  11.96 ms |                       6.39 ms |     5.80 ms |                                3.28 ms |       1.82 ms |
| ui-1024          |  11.33 ms |                       7.51 ms |     9.75 ms |                                5.15 ms |       2.67 ms |
| noise-1024       |  14.71 ms |                       6.82 ms |     9.87 ms |                                5.22 ms |       2.72 ms |
| identical-1024   |  13.65 ms |                       6.76 ms |     9.49 ms |                                5.18 ms |       2.79 ms |
| ui-1080p         |  24.56 ms |                      14.21 ms |    24.51 ms |                               12.42 ms |       8.89 ms |

El SIMD exacto con caché gana en 0/7 casos de prueba frente a Rust (1.39–1.93× la latencia de Rust). Es una ventaja condicionada a un flujo de trabajo con una referencia estable, no la afirmación principal sobre la API por defecto.

## Controles e interpretación

El control del mismo par suministra una y otra vez el par original y los mismos búferes:

| Carga de trabajo | JS actual | JS con contexto de referencia | SIMD exacto | SIMD exacto con contexto de referencia | Rust Gaussian |
| ---------------- | --------: | ----------------------------: | ----------: | -------------------------------------: | ------------: |
| tiny-ui          |   0.31 ms |                       0.16 ms |     0.10 ms |                                0.07 ms |       0.05 ms |
| noise-256        |   4.30 ms |                       2.16 ms |     1.78 ms |                                1.09 ms |       0.78 ms |
| photo-jpeg       |  12.09 ms |                       5.58 ms |     5.62 ms |                                3.17 ms |       3.16 ms |
| ui-1024          |  12.06 ms |                       6.92 ms |     9.63 ms |                                5.16 ms |       5.48 ms |
| noise-1024       |  15.32 ms |                       7.03 ms |     9.54 ms |                                5.06 ms |       5.61 ms |
| identical-1024   |  14.41 ms |                       6.84 ms |     9.95 ms |                                5.11 ms |       5.58 ms |
| ui-1080p         |  26.50 ms |                      14.19 ms |    24.51 ms |                               12.22 ms |      17.78 ms |

El control de búferes rotatorios copia el mismo contenido de píxeles original en ocho pares de búferes independientes. Ayuda a distinguir los efectos de direcciones de datos y localidad de los cambios en el contenido de las imágenes. En este control, los contextos de referencia también se reconstruyen dentro de cada llamada:

| Carga de trabajo | JS actual | JS con contexto de referencia | SIMD exacto | SIMD exacto con contexto de referencia | Rust Gaussian |
| ---------------- | --------: | ----------------------------: | ----------: | -------------------------------------: | ------------: |
| tiny-ui          |   0.23 ms |                       0.24 ms |     0.10 ms |                                0.14 ms |       0.05 ms |
| noise-256        |   4.29 ms |                       4.00 ms |     1.75 ms |                                2.39 ms |       0.78 ms |
| photo-jpeg       |  12.05 ms |                      10.72 ms |     5.76 ms |                                6.69 ms |       1.81 ms |
| ui-1024          |  12.17 ms |                      13.39 ms |     9.68 ms |                               10.57 ms |       2.79 ms |
| noise-1024       |  15.02 ms |                      13.39 ms |    10.00 ms |                               10.65 ms |       2.75 ms |
| identical-1024   |  13.86 ms |                      13.28 ms |     9.69 ms |                               10.90 ms |       2.79 ms |
| ui-1080p         |  25.51 ms |                      27.71 ms |    24.98 ms |                               25.63 ms |       7.84 ms |

Cambiar los píxeles cambia tanto la localidad como la carga numérica. Las diferencias entre modos no deben atribuirse solo a aciertos de caché. Se conservan la generación del conjunto de entradas, los hashes de bytes únicos y los hashes de referencia. Una pasada exploratoria anterior desplazaba las dos imágenes de forma independiente; este protocolo final conserva su relación de edición local y añade el control de píxeles idénticos en búferes distintos.

## Qué significa “en caliente”

Todas las implementaciones vuelven a hacer la comparación en cada llamada medida. En caliente significa que ya terminó la preparación del código, de la instancia y del espacio de trabajo; no significa que los resultados de la comparación estén memoizados. Solo los contextos de referencia nombrados explícitamente retienen datos preparados de una imagen concreta, y solo el modo de referencia estable se beneficia de retenerlos entre llamadas. La función pública actual `ssim(a,b)` no guarda en caché resultados de imágenes ni estadísticas de referencia.

Tres rondas usan un proceso de Node nuevo por implementación y modo (60 procesos, cada uno con siete casos de prueba) y rotan el orden de los procesos. Cada caso de prueba tiene ocho calentamientos, doce muestras por ronda, lotes con un objetivo de 8 ms y un máximo de 32 llamadas, y la recolección de basura fuera del temporizador. Las medianas usan las 36 muestras. Todas las filas son de solo puntuación, con los mismos bytes RGBA decodificados originales, ventanas gaussianas nominales de 11×11 y constantes por defecto. Se miden la validación, la preparación, las copias ordinarias de entrada, el filtrado, la agregación, las asignaciones y las reconstrucciones de caché necesarias. Se excluyen las importaciones, la decodificación, la generación del conjunto y la preparación única. Las primeras llamadas medidas registradas ocurren después de las comprobaciones previas de corrección y no son mediciones de arranque en frío. Los valores por defecto de hilos no cambian; son tiempos de reloj, no costes de CPU normalizados.

## Precisión y comprobaciones independientes

Cada implementación que no es de Rust se comprueba contra la puntuación actual de JavaScript de referencia de los autores para cada par de los conjuntos que cambian; las puntuaciones coinciden bit a bit. Las entradas se hashean antes y después de la medición. Las medianas de las muestras sin procesar y los agregados de error de puntuación se recalculan al producir este informe. Los hashes del código fuente y del binding se comprueban antes y después de la ejecución y otra vez durante la generación del informe.

El pipeline Gaussian público de Rust fijado difiere en el preprocesamiento y en los cálculos numéricos, y no se afirma que devuelva puntuaciones SSIM idénticas. En la ejecución aparte con las 1,167 puntuaciones publicadas completas, su error máximo frente a las puntuaciones de los autores es 0.1213, frente a 8.17e-14 del perfil de los autores en SSIM.js. Es una medición de fidelidad a la referencia, no una afirmación sobre el lenguaje Rust ni sobre la calidad perceptiva en general. Las pruebas independientes de momentos centrados, de puntuaciones negativas y analíticas con imágenes constantes complementan las comprobaciones con valores publicados.

## Por qué se especializa 11×11

El valor por defecto de MATLAB de los autores es `fspecial('gaussian',11,1.5)`; consulta [la referencia conservada](../assets/ssim/ssim.m#L98). Otros tamaños de ventana siguen siendo parámetros válidos y el JavaScript de producción los admite. Reproducir sus resultados publicados por defecto requiere, en concreto, la configuración por defecto.

Los núcleos WASM de investigación usan bucles y tamaños de anillo fijos de 11 coeficientes para que el compilador especialice ese caso común sin cambiar ningún peso ni ninguna posición de ventana. El núcleo de JavaScript de producción es genérico; el desenrollado experimental de 11 coeficientes en JavaScript no se adoptó porque no mejoraba el rendimiento de forma consistente. Una ruta rápida compilada que se publique debe conservar una implementación genérica de respaldo para ventanas, constantes y preprocesamiento personalizados. Reducir el tamaño de ventana para ganar velocidad cambia la configuración de la comparación; no es una optimización de implementación neutral respecto a la fidelidad.

## Reproducir e inspeccionar

```sh
node benchmarks/precision/rust-changing.mjs
node scripts/report-rust-changing.mjs
```

Usa las dependencias de comparación existentes del repositorio, las privadas, y el núcleo compilado. [Las ejecuciones sin procesar, los hashes de bytes, las puntuaciones y las muestras de preparación](../benchmarks/precision/results/rust-changing.json) contienen los cuatro modos y la instantánea exacta del código fuente. `--quick` es una comprobación de humo y no puede generar este informe. Las implementaciones de investigación siguen aisladas; este trabajo no cambia el código de ejecución ni la API y no hace escrituras remotas.
