<!-- i18n source=54a4358c3bf7 SPEED_SUMMARY=bdf437779ea5 -->

# Cerca del artículo.<br>Comprobado con los datos.

SSIM.js reproduce los resultados de SSIM gaussiano de los autores originales. Es una afirmación numérica comprobable, y esta página la comprueba. Hasta qué punto SSIM coincide con el juicio de las personas es otra cuestión, que aquí se comprueba con los conjuntos de datos publicados.

<div class="metric-grid">
<div><strong>1,167</strong><span>puntuaciones publicadas reproducidas</span></div>
<div><strong>8.17 × 10<sup>−14</sup></strong><span>error absoluto máximo de puntuación</span></div>
<div><strong>964</strong><span>imágenes distorsionadas con valoraciones humanas</span></div>
</div>

## ¿Da la misma respuesta?

La comparación usa las puntuaciones LIVE e IVC publicadas por los autores, no valores generados por SSIM.js. Las 1,167 comparaciones pasan, con un error absoluto medio de **6.08 × 10<sup>−15</sup>**. Es una coincidencia hasta la precisión de coma flotante, no una promesa de identidad bit a bit.

![Puntuaciones publicadas por los autores frente a las puntuaciones de SSIM.js; los puntos siguen la línea identidad](research-plots/fidelity.svg)

<details>
<summary>¿Qué hubo que igualar?</summary>

El algoritmo predeterminado usa ventanas gaussianas de 11×11 (sigma 1.5), momentos poblacionales, las constantes de los autores, el promedio sobre ventanas válidas, el redondeo de luminancia compatible con MATLAB y la selección automática de escala.

Igualar solo la fórmula de SSIM no basta. La alineación del núcleo para tamaños de ventana pares y el redondeo a escala de grises también tienen que seguir el código de los autores; si no, las puntuaciones se alejan de las publicadas. El filtrado separable conserva todos los coeficientes gaussianos y reduce el cálculo; pruebas independientes de momentos centrados comprueban las puntuaciones locales.

[Lee la investigación completa sobre la fidelidad](docs/Reference-fidelity.md).

</details>

## ¿Coincide con lo que ven las personas?

En estos dos conjuntos de datos, SSIM.js reproduce las correlaciones de rangos de los autores con las valoraciones humanas de calidad. Una correlación más alta indica más coincidencia al ordenar la calidad de las imágenes; no es un porcentaje de predicciones correctas.

| Conjunto de datos | Imágenes distorsionadas | Spearman de los autores | Spearman de SSIM.js | Kendall tau-b de los autores / SSIM.js |
| ----------------- | ----------------------: | ----------------------: | ------------------: | -------------------------------------: |
| LIVE              |                     779 |                0.947904 |            0.947904 |                               0.796291 |
| IVC               |                     185 |                0.901820 |            0.901820 |                               0.722305 |

![SSIM frente a las valoraciones humanas de calidad en LIVE e IVC; cada punto representa una imagen distorsionada](research-plots/opinion.svg)

Las puntuaciones de diferencia de opinión de LIVE se cambian de signo para que un valor más alto indique mejor calidad; las puntuaciones medias de opinión de IVC ya tienen ese sentido. El análisis de correlación excluye los 203 registros de imágenes originales de LIVE.

<details>
<summary>Qué demuestran estos resultados y qué no</summary>

Son resultados descriptivos sobre datos existentes, no un nuevo experimento subjetivo ni una afirmación de que SSIM prediga la preferencia de cada persona. El análisis no aplica ninguna transformación logística ajustada y no atribuye significación a las diferencias pequeñas entre métodos. Los defectos en capturas de pantalla, los cambios exactos de color y las ediciones pequeñas necesitan su propia evaluación.

[Análisis de correlación completo](docs/Reference-fidelity.md#human-rating-correlation-is-a-separate-question) · [Coeficientes sin procesar y protocolo](docs/benchmarks/author-opinion.json) · [Estudios por aplicación](docs/Applications.md)

</details>

## ¿A qué renuncia Weber?

Weber es el algoritmo alternativo: ventanas uniformes calculadas con sumas móviles. Con los mismos 1,167 pares tarda el 35% del tiempo de Gaussian (mediana de 4.7 ms frente a 13.0 ms por llamada). Sus puntuaciones quedan a 0.024 de las publicadas de media y a 0.154 como máximo. Su orden de la calidad de imagen se mantiene a menos de 0.002 del de Gaussian en LIVE y queda por detrás en IVC.

| Conjunto de datos | Imágenes distorsionadas | Spearman Gaussian | Spearman Weber | Kendall tau-b Gaussian | Kendall tau-b Weber |
| ----------------- | ----------------------: | ----------------: | -------------: | ---------------------: | ------------------: |
| LIVE              |                     779 |             0.948 |          0.947 |                  0.796 |               0.795 |
| IVC               |                     185 |             0.902 |          0.849 |                  0.722 |               0.661 |

Por tipo de distorsión en LIVE (Spearman):

| Distorsión             | Imágenes | Gaussian | Weber |
| ---------------------- | -------: | -------: | ----: |
| JPEG 2000              |      169 |    0.961 | 0.960 |
| JPEG                   |      175 |    0.976 | 0.976 |
| Ruido blanco           |      145 |    0.969 | 0.960 |
| Desenfoque gaussiano   |      145 |    0.952 | 0.956 |
| Desvanecimiento rápido |      145 |    0.956 | 0.954 |

Los tiempos son medianas de llamadas que solo devuelven la puntuación, sobre píxeles decodificados, medidas con Node 22.23 en un Intel Xeon a 2.30 GHz. Los tiempos absolutos dependen de la máquina y del tamaño de la imagen.

[Elegir un algoritmo](docs/Algorithms.md) · [Informe sin procesar](docs/benchmarks/algorithm-choice.json)

## Más que una sola puntuación de referencia

| Comprobación                                | Qué protege                                                                                         |
| ------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Puntuaciones de referencia publicadas       | Toda la cadena de decodificación, luminancia, escala y SSIM.                                        |
| Cálculos independientes de ventanas locales | Pesos gaussianos, entradas fraccionarias, ventanas pares e impares y cada posición del mapa.        |
| Casos límite analíticos                     | Identidad, puntuaciones negativas y el comportamiento con constantes de estabilidad cero.           |
| Corpus de Weber de 1,201 pares              | Más de 190 millones de valores locales del mapa, contrastados con resultados de referencia fijados. |
| Comprobaciones del paquete y del navegador  | ESM, CommonJS, declaraciones, Chromium, Firefox, WebKit y Safari real.                              |

La versión pasa 89 pruebas con un 100% de cobertura de líneas, ramas y funciones del núcleo, además del corpus completo y las comprobaciones de referencia. La cobertura es una salvaguarda; no demuestra que el código sea correcto.

[Cómo se comprueba SSIM.js](docs/Validation.md) · [CI actual](https://github.com/obartra/ssim/actions)

## ¿Qué velocidad tiene?

El núcleo ocupa **3.92 KiB con gzip**, sin dependencias en tiempo de ejecución. La velocidad depende del tamaño de la imagen, del algoritmo y del dispositivo.

<!-- SPEED_SUMMARY:START -->

Gaussian es de 2.3 a 5.1 veces más rápido que el SSIM gaussiano en JavaScript de uso extendido que le sigue en velocidad. Weber es de 2.3 a 3.7 veces más rápido que el SSIM de cualquier tipo que le sigue en velocidad en la captura de pantalla de 1920×1080 y la foto de 1024×768; en la miniatura de 256×256, image-ssim va por delante con 0.94 ms frente a 1.03 ms. Weber es de 13 a 30 veces más rápido que ssim.js 3.5.0 y devuelve las mismas puntuaciones.

<!-- SPEED_SUMMARY:END -->

La [comparación de velocidad](./#speed-section) muestra todas las bibliotecas con tres pares de imágenes y repite la ejecución en tu navegador. Son llamadas tras el calentamiento, sobre imágenes decodificadas, que devuelven una puntuación. Cada biblioteca prepara las imágenes de forma distinta, así que un tiempo menor no hace intercambiables dos puntuaciones.

[Método, versiones y cifras sin procesar](docs/Comparison.md)

## Reproduce las pruebas

```sh
npm ci
npm run build
npm run validate:reference -- --output /tmp/author-reference.json
npm run validate:corpus -- --all-live --output /tmp/ssim-corpus.json
```

Los informes de referencia registran los hashes de la entrada, del código fuente y de la compilación, las opciones y las puntuaciones por imagen. Se exige un error máximo de `1e-10` respecto a las puntuaciones de los autores. El análisis de las valoraciones humanas usa los datos de opinión publicados, con el orden comprobado y rangos que tienen en cuenta los empates.

[Fuentes de referencia e instrucciones para reproducir](docs/Reference-fidelity.md#reproduce) · [Informe de puntuaciones sin procesar](docs/benchmarks/author-reference-node24.json) · [Métodos de medición](docs/Comparison.md)

Basado en [Wang et al., _Image Quality Assessment: From Error Visibility to Structural Similarity_ (2004)](https://ece.uwaterloo.ca/~z70wang/research/ssim/). Los reconocimientos de conjuntos de datos, algoritmos y terceros están en las [licencias del repositorio](https://github.com/obartra/ssim/tree/master/LICENSES).
