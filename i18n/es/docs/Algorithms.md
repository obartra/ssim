<!-- i18n source=a8c169729bc3 -->

# Elegir un algoritmo

SSIM.js tiene dos algoritmos. Gaussian da las cifras de los autores. Weber renuncia a esa coincidencia a cambio de tiempo. Esta página pone cifras a ese intercambio.

|                                                                      | `gaussian` (predeterminado)                                                                             | `weber`                                                                        |
| -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| Elígelo cuando                                                       | La puntuación tenga que coincidir con resultados publicados, otras herramientas o umbrales de artículos | El tiempo por comparación importe más que coincidir con los valores publicados |
| Distancia a las 1,167 puntuaciones publicadas por los autores        | Media 6.08 × 10<sup>−15</sup>, como máximo 8.17 × 10<sup>−14</sup>                                      | Media 0.024, como máximo 0.154                                                 |
| Concordancia de rangos con valoraciones humanas, LIVE (779 imágenes) | Spearman 0.948                                                                                          | Spearman 0.947                                                                 |
| Concordancia de rangos con valoraciones humanas, IVC (185 imágenes)  | Spearman 0.902                                                                                          | Spearman 0.849                                                                 |
| Mediana de tiempo por llamada con esos pares                         | 13.0 ms                                                                                                 | 4.7 ms, el 35% de Gaussian                                                     |
| Ventana local                                                        | Gaussiana de 11×11, sigma 1.5                                                                           | Caja uniforme de 11×11                                                         |

Selecciona Weber con `ssim(a, b, { ssim: 'weber' })`. Las dos puntuaciones no son intercambiables: un umbral ajustado con una no sirve para la otra.

## Qué significan las cifras

**La distancia a las puntuaciones publicadas** es la diferencia absoluta entre la puntuación de cada algoritmo y la que publicaron los autores para el mismo par de imágenes, sobre sus resultados de LIVE e IVC. Gaussian coincide hasta la precisión de coma flotante. Weber es otra configuración de la métrica, así que su distancia es una propiedad del algoritmo, no un error.

**La concordancia de rangos** es la correlación de Spearman entre las puntuaciones de un algoritmo y las valoraciones de calidad que dieron personas a las mismas imágenes distorsionadas. Un valor más alto indica que el algoritmo ordena las imágenes de forma más parecida a como lo hacen las personas. No es un porcentaje de predicciones correctas. En LIVE, los dos algoritmos quedan a menos de 0.002 entre sí. En IVC, Weber queda 0.053 por debajo.

**El tiempo** es la mediana de llamadas que solo devuelven la puntuación, sobre píxeles decodificados, medida con Node 22.23 en un Intel Xeon a 2.30 GHz. Los tiempos absolutos dependen de la máquina y del tamaño de la imagen, así que la cifra que importa es la proporción. Ejecuta la medición de velocidad en la [zona de pruebas](../demo/README.md) para medir los dos en tu propio dispositivo.

Concordancia de rangos por tipo de distorsión en LIVE (Spearman):

| Distorsión             | Imágenes | Gaussian | Weber |
| ---------------------- | -------: | -------: | ----: |
| JPEG 2000              |      169 |    0.961 | 0.960 |
| JPEG                   |      175 |    0.976 | 0.976 |
| Ruido blanco           |      145 |    0.969 | 0.960 |
| Desenfoque gaussiano   |      145 |    0.952 | 0.956 |
| Desvanecimiento rápido |      145 |    0.956 | 0.954 |

[Informe sin procesar](benchmarks/algorithm-choice.json). Reprodúcelo con `npm run benchmark:algorithms`.

## Cómo calcula cada uno

Gaussian usa ventanas gaussianas densas de 11×11 con sigma 1.5, luminancia de MATLAB, la selección de escala de los autores y agregación por media. Filtra de forma separable y simétrica para ventanas impares, y de forma directa para ventanas pares explícitas. Conserva todos los coeficientes gaussianos. Pruebas independientes de momentos centrados cubren cada posición del mapa local. Consulta [Fidelidad a la referencia](Reference-fidelity.md).

Weber usa ventanas uniformes calculadas con sumas móviles, luminancia entera, su propio origen de submuestreo y momentos locales cuantizados a 1/1024. Las sumas amplias evitan que las ventanas grandes se desborden. El submuestreo automático convierte los píxeles a luminancia antes de promediar, y Weber redondea a enteros las muestras conservadas. El canal alfa se ignora. Consulta [Uso](Usage.md) para ver los controles de preprocesado y la geometría de las ventanas.

Los dos devuelven una puntuación de forma predeterminada y un mapa de similitud con `{ map: true }`.

## Verificación

La comprobación previa a cada versión verifica las 1,167 puntuaciones de los autores con Gaussian. A Weber lo contrasta con resultados de referencia fijados en 1,201 pares de imágenes, con las dos configuraciones de escala de grises y cada valor del mapa local. Con Gaussian, las zonas con constantes cero siguen la regla por partes de los autores. Weber puede devolver puntuaciones indefinidas con entradas degeneradas.
