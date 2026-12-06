<!-- i18n source=552055363e7a REFERENCE_RESULTS=98ba0c6d970a REFERENCE_CONFORMANCE=a4acfbe7450e REFERENCE_OPINION=89d6b1efbc8a -->

# Fidelidad a la referencia de los autores de SSIM

El algoritmo por defecto, `gaussian`, es el perfil de la referencia de los autores. Usa una implementación gaussiana separable con las convenciones de luminancia y de submuestreo de MATLAB necesarias para reproducir las puntuaciones publicadas por los autores.

```js
import { ssim } from 'ssim.js'
const result = ssim(referenceRGBA, testRGBA, { ssim: 'gaussian' })
```

Esto selecciona una ventana gaussiana de 11×11 con sigma 1.5, momentos poblacionales, K1=0.01, K2=0.03, L=255, agregación por media sobre las ventanas válidas, luminancia en bytes redondeada compatible con MATLAB y la selección automática de escala de los autores. Las opciones explícitas pueden sobrescribir el perfil; al hacerlo cambian qué referencia y qué ajustes publicados se aplican. El canal alfa se ignora; compón las imágenes transparentes antes de compararlas.

`ssim(a, b)` selecciona este perfil. `{ ssim: 'weber' }` selecciona el otro algoritmo; consulta [Elegir un algoritmo](Algorithms.md).

## Dos convenciones deciden la coincidencia

Los autores publican tanto `ssim_index.m` (una sola escala) como `ssim.m` (selección de escala sugerida). Sus archivos descargados `ssim.m`, las puntuaciones de LIVE y las puntuaciones de IVC son idénticos byte a byte a las copias incluidas en este repositorio; los hashes están registrados en los datos de prueba exportados de los autores y en el informe. Los valores publicados son referencias independientes, no puntuaciones generadas por esta biblioteca.

Dos detalles deciden si una implementación las reproduce:

1. El origen de la correlación con núcleos pares de MATLAB es `floor((size(h)+1)/2)`, con indexación desde uno. En el promedio de 2×2 que se usa en el submuestreo, la primera muestra cubre las posiciones 0 y 1. Cubrir en su lugar -1 y 0, reflejando -1 en el borde, desplaza la fase un píxel. Eso puede cambiar una puntuación media en unos 0.047 en LIVE y 0.122 en IVC.
2. Los coeficientes de escala de grises documentados por MATLAB se aplican antes de redondear el resultado a un byte. Redondear antes los coeficientes a cinco decimales deja discrepancias menores.

La recreación en Octave del repositorio, `generate/computed_ssim.mat`, difiere de los valores publicados por las mismas razones. Por tanto, coincidir con una recreación no demuestra fidelidad a las puntuaciones publicadas.

Fuentes: [referencia y puntuaciones publicadas de los autores](https://ece.uwaterloo.ca/~z70wang/research/ssim/), [artículo de 2004](https://ece.uwaterloo.ca/~z70wang/publications/ssim.html), [origen de imfilter en MATLAB](https://www.mathworks.com/help/images/ref/imfilter.html), [coeficientes de rgb2gray en MATLAB](https://www.mathworks.com/help/matlab/ref/rgb2gray.html).

## Por qué el filtrado gaussiano separable conserva el algoritmo

Para la gaussiana isotrópica, el peso bidimensional normalizado se factoriza como `w(x,y) = g(x) g(y)`. Por eso, aplicar un filtro horizontal y otro vertical calcula los mismos cinco momentos ponderados que un filtro 2D directo: E[x], E[y], E[x²], E[y²] y E[xy]. Los dos usan la misma ecuación SSIM poblacional y la misma media aritmética de las puntuaciones locales válidas. Esto cambia la cantidad de cálculo, no los pesos gaussianos. El orden de las sumas en coma flotante puede cambiar los últimos bits; no se promete identidad bit a bit. Los tamaños pares explícitos de Gaussian usan el núcleo directo, así que se respeta la geometría pedida.

Unas pruebas independientes de momentos centrados comprueban cada posición local del mapa con entradas fraccionarias y ventanas pares e impares. Las comprobaciones con imágenes publicadas prueban el pipeline RGBA completo. El perfil también conserva el tratamiento por partes que hace la referencia cuando las constantes de estabilidad son cero.

## Reproducción de las puntuaciones publicadas

<!-- REFERENCE_RESULTS:START -->

Las **1,167 comparaciones con puntuaciones publicadas** pasan. El perfil Gaussian tiene un error absoluto máximo en la puntuación media de **8.17e-14** y un error absoluto medio de **6.08e-15**. Es una reproducción numérica con precisión de coma flotante, no una igualdad bit a bit.

| Perfil público            | Error absoluto medio | Error absoluto máximo |
| ------------------------- | -------------------: | --------------------: |
| SSIM.js Gaussian          |             6.08e-15 |              8.17e-14 |
| SSIM.js Weber             |               0.0240 |                 0.154 |
| BlazeDiff JS Gaussian     |              0.00348 |                 0.121 |
| BlazeDiff Rust Gaussian   |              0.00348 |                 0.121 |
| image-ssim                |               0.0614 |                 0.306 |
| BlazeDiff CoV por defecto |               0.0691 |                 0.933 |

![Error de la puntuación frente a la referencia publicada de los autores](assets/reference-fidelity.svg)

<!-- REFERENCE_RESULTS:END -->

El índice de LIVE tiene 982 registros, de los cuales 203 son de imágenes originales. Las correlaciones subjetivas excluyen esos originales y usan las 779 imágenes distorsionadas. IVC tiene 185 imágenes distorsionadas; su orden sale de la hoja Sheet2 del MOS.xls original, comprobada contra cada valor MOS suministrado con la precisión registrada. Ninguna puntuación se reordenó comparándola con un resultado SSIM calculado.

El [informe de precisión sin procesar](benchmarks/author-reference-node24.json) registra los hashes de entrada codificados y decodificados, las opciones del perfil, los hashes de origen y las salidas por imagen. Las demás bibliotecas usan sus pipelines públicos sobre los mismos bytes RGBA decodificados; sus ajustes están registrados en los adaptadores identificados por huella. Una escala de grises, una selección de escala, un paso, unos pesos o una agregación distintos pueden explicar una desviación respecto a la puntuación de referencia; eso por sí solo no demuestra que otra biblioteca tenga un error.

## Las comprobaciones analíticas revelan contratos de agregación distintos

Unas pruebas con RGBA en escala de grises y opaco aíslan el comportamiento de la agregación del color, el canal alfa y la decodificación de imágenes. Un cambio de luminancia constante tiene un SSIM medio de forma cerrada de aproximadamente 0.801893; un tablero de ajedrez con el contraste invertido tiene un SSIM medio negativo.

<!-- REFERENCE_CONFORMANCE:START -->

| Caso analítico            | Gaussian de los autores | BlazeDiff CoV por defecto | Misma API dispersa, agregación por media |
| ------------------------- | ----------------------: | ------------------------: | ---------------------------------------: |
| identity                  |                1.000000 |                  1.000000 |                                 1.000000 |
| constant-luminance-change |                0.801893 |                  1.000000 |                                 0.801893 |
| contrast-reversal         |               -0.996406 |                  1.000000 |                                -0.996270 |

<!-- REFERENCE_CONFORMANCE:END -->

En BlazeDiff 2.0.0, la versión fijada, la agregación CoV por defecto describe la dispersión de las puntuaciones locales en lugar de su media aritmética. Por eso puede devolver 1 con estas entradas que no son idénticas. Configurar la misma API dispersa pública con `{ hitchhikers: { covPooling: false } }` recupera la agregación por media; las pequeñas diferencias que quedan se deben a los pesos, el paso y la precisión. Es un motivo concreto para distinguir contratos de agregación en lugar de llamar a cualquier resultado una puntuación SSIM equivalente a la referencia, o de declarar incorrecta toda la biblioteca.

La suite de regresión también comprueba analíticamente el resultado negativo exacto del tablero de ajedrez en cada posición del mapa con ventanas de 2×2 y 11×11. No se introduce ningún recorte de puntuaciones ni ninguna etiqueta inventada de opinión humana. [Todas las pruebas analíticas](benchmarks/analytical-conformance-node24.json).

## La correlación con las valoraciones humanas es otra cuestión

<!-- REFERENCE_OPINION:START -->

El perfil Gaussian reproduce los dos resultados de correlación de rangos publicados, incluidos los coeficientes subyacentes con precisión completa:

| Perfil                    | Spearman en LIVE | Kendall tau-b en LIVE | Spearman en IVC | Kendall tau-b en IVC |
| ------------------------- | ---------------: | --------------------: | --------------: | -------------------: |
| Publicado por los autores |         0.947904 |              0.796291 |        0.901820 |             0.722305 |
| SSIM.js Gaussian          |         0.947904 |              0.796291 |        0.901820 |             0.722305 |
| SSIM.js Weber             |         0.946737 |              0.794720 |        0.848942 |             0.660770 |

[Análisis completo, con las correlaciones de las demás bibliotecas](benchmarks/author-opinion.json).

<!-- REFERENCE_OPINION:END -->

El DMOS de LIVE se invierte de signo para que los valores altos indiquen mejor calidad; el MOS de IVC ya tiene ese sentido. Spearman y Kendall tau-b miden el acuerdo en la ordenación. No hay ninguna transformación logística ajustada, ningún experimento subjetivo nuevo ni ninguna afirmación de significación de que una correlación cercana sea mejor que otra. Una variante puede correlacionar bien con las valoraciones humanas y aun así diferir del algoritmo numérico de los autores.

## Precisión y velocidad son afirmaciones distintas

La precisión se mide más arriba, en LIVE e IVC. La velocidad se mide con otros pares de imágenes, frente a las demás bibliotecas SSIM de JavaScript: consulta [Velocidad frente a otras bibliotecas SSIM](Comparison.md).

Una afirmación defendible nombra la referencia, las entradas, los ajustes, la tolerancia, las bibliotecas probadas y la carga de trabajo. Los momentos uniformes y cuantizados de Weber son una alternativa explícita, no un sustituto de la configuración gaussiana del artículo. Consulta [Elegir un algoritmo](Algorithms.md).

## Reproducir

```sh
npm ci
npm run build
npm ci --prefix benchmarks/competitors
npm run validate:reference -- --competitors --output /tmp/author-reference.json
npm run validate:conformance -- --output /tmp/analytical.json

python -m venv /tmp/ssim-reference
/tmp/ssim-reference/bin/pip install -r generate/reference-requirements.txt
/tmp/ssim-reference/bin/python scripts/analyze-reference.py --input /tmp/author-reference.json --output /tmp/opinion.json
```

Las pruebas y la validación leen el JSON de puntuaciones de los autores incluido en el repositorio, sin Python. El comando opcional `scripts/export-reference.py --output /tmp/author-scores.json` extrae los valores MAT sin modificar, verifica los hashes de origen y el orden del XLS, y no escribe datos de prueba de forma implícita. El comando de validación completo impone un error máximo de 1e-10 frente a las puntuaciones de los autores. Los informes rechazan bundles que cambian.

La generación del informe recalcula de forma independiente los errores agregados y rechaza cambios en los scripts de origen, los locks de dependencias, los scripts y requisitos del análisis subjetivo o los ajustes del perfil canónico. Una afirmación publicada no puede basarse solo en los campos de resumen que declara un informe.
