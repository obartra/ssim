<!-- i18n source=968d0030c785 -->

# Uso

```js
import { ssim } from 'ssim.js'
const { mssim, performance } = ssim(image1, image2, options)
// Request local scores when needed:
const { ssim_map } = ssim(image1, image2, { ...options, map: true })
```

`image1` e `image2` son objetos RGBA decodificados con `width` y `height` enteros positivos e iguales, y un `Uint8ClampedArray` o `Uint8Array` (incluido `Buffer` de Node) llamado `data` que contiene `width * height * 4` valores. Usa `ImageData` del navegador o construye la misma forma a partir de un decodificador. Una ruta, una URL o un búfer de imagen codificada no son objetos de datos de imagen. Decodifica primero; la carga queda fuera de la API de comparación, que es síncrona.

El canal alfa no interviene en la conversión a escala de grises. Para comparaciones en las que importa la transparencia, compón primero las dos imágenes sobre el mismo fondo. Alinea las imágenes y aplica la misma orientación y el mismo tratamiento del color en tu decodificador. SSIM no hace registro de imágenes, no detecta objetos y no compensa desplazamientos.

## Elige un algoritmo

El predeterminado es Gaussian con la configuración de referencia de los autores: `ssim: 'gaussian'`, `rgb2grayVersion: 'matlab'` y `downsample: 'wang'`. `{ ssim: 'weber' }` selecciona Weber, que tiene sus propios valores predeterminados: `rgb2grayVersion: 'integer'` y `downsample: 'original'`. Consulta [Algoritmos](Algorithms.md) para ver qué cuesta cada opción, y [Fidelidad a la referencia](Reference-fidelity.md).

De forma predeterminada se devuelve la puntuación media. `map: true` añade el mapa numérico local; omitirlo no cambia el cálculo ni la precisión de la puntuación.

## Opciones

| Opción            | Predeterminado | Valores aceptados / comportamiento                                  |
| ----------------- | -------------- | ------------------------------------------------------------------- |
| `map`             | `false`        | Booleano; reserva y devuelve el mapa local solo cuando es true      |
| `ssim`            | `'gaussian'`   | `'gaussian'`, `'weber'`                                             |
| `windowSize`      | `11`           | Tamaño de la ventana local; usa un entero positivo                  |
| `k1`              | `0.01`         | Primera constante de estabilidad, no negativa                       |
| `k2`              | `0.03`         | Segunda constante de estabilidad, no negativa                       |
| `bitDepth`        | `8`            | Profundidad de bits del canal para las constantes de rango dinámico |
| `downsample`      | `'wang'`       | `'wang'`, `'original'` o `false`; `'fast'` equivale a `false`       |
| `maxSize`         | `256`          | Parámetro de escala del submuestreo `wang` / `original`             |
| `rgb2grayVersion` | `'matlab'`     | `'integer'`, `'original'` o `'matlab'`                              |

Los valores predeterminados que se muestran son los de Gaussian. Gaussian coincide con la referencia de los autores; Weber usa ventanas de caja densas y tarda menos. Sus puntuaciones no son intercambiables. Cualquier otro valor de `ssim` lanza `TypeError`.

El submuestreo original aplica un filtro de paso bajo y un paso entero que se deriva del tamaño de la imagen y de `maxSize`; no garantiza un límite estricto para las dimensiones de salida. `false` omite este paso, y `'fast'` también. El paquete nunca redimensiona una imagen al cargarla.

`bitDepth` afecta a las constantes de estabilidad, no a la decodificación ni al almacenamiento de la imagen. Cambiarlo no convierte una entrada de 8 bits en datos de mayor precisión. Con constantes de estabilidad cero, Weber puede producir divisiones indefinidas. El perfil `gaussian` conserva la regla por partes de los autores para zonas degeneradas. Usa los valores predeterminados salvo que reproduzcas una configuración de referencia concreta.

## Submuestreo y tamaño del mapa

Para `original` y `wang`, el paso es `max(1, round(min(width,height) / (maxSize ?? 256)))`. Las dimensiones conservadas son `ceil(width / stride)` por `ceil(height / stride)`. `maxSize` no limita la dimensión más larga. Un mapa denso de k×k tiene entonces el ancho o el alto conservado menos k más uno. Los dos algoritmos conservan el tamaño de ventana pedido.

Los dos modos automáticos difieren en el origen de la ventana de promedio para pasos pares. `wang` sigue el código MATLAB de los autores; `original` es el predeterminado de Weber. Los dos convierten RGB a luminancia redondeada en bytes antes de promediar. Solo Weber redondea después a enteros las muestras promediadas. `false` y `'fast'` dejan los píxeles sin escalar; si quieres redimensionar, hazlo de forma explícita antes de la comparación.

## Resultados

| Campo         | Significado                                                                                           |
| ------------- | ----------------------------------------------------------------------------------------------------- |
| `mssim`       | Puntuación de similitud estructural media; no es la métrica multiescala MS-SSIM, que es otra distinta |
| `ssim_map`    | `{ width, height, data }` con las puntuaciones locales por filas, presente solo con `map: true`       |
| `performance` | Tiempo de comparación transcurrido en milisegundos, sin la decodificación                             |

Las dimensiones del mapa dependen del submuestreo y de la implementación. No supongas que el mapa tiene las mismas dimensiones que la entrada. Una puntuación de `1` indica la similitud máxima con esa configuración, no demuestra que los datos RGBA sean exactamente iguales. Las puntuaciones pueden ser negativas y no son porcentajes. No existe un umbral universal de calidad aceptable.

Los dos algoritmos lanzan `RangeError` si alguna de las dimensiones efectivas de la imagen tras el submuestreo es menor que `windowSize`.

## Validación

SSIM.js rechaza objetos de imagen mal formados, almacenamiento que no es de bytes, dimensiones que no coinciden y búferes cuya longitud no es exactamente `width * height * 4`. Las dos dimensiones y el número de bytes RGBA deben ser enteros seguros positivos. Se aceptan vistas de bytes de otro realm y vistas sobre búferes subyacentes más grandes; la longitud de la vista determina el número de píxeles. La validación no copia los píxeles de entrada.

Los nombres de opción desconocidos y los valores de enumeración no válidos lanzan `TypeError`. Las opciones numéricas deben ser finitas: `k1` y `k2` no son negativas y sus constantes de estabilidad al cuadrado no deben desbordarse; `windowSize` y `maxSize` son enteros seguros positivos; `bitDepth` es un entero de 1 a 32. Un `maxSize: undefined` explícito mantiene el submuestreo predeterminado. En las demás opciones numéricas, `undefined` no es válido, para no sustituir en silencio los valores predeterminados y propagar NaN.

Los tipos de objeto, datos o enumeración mal formados producen `TypeError`; las dimensiones, longitudes, opciones numéricas no válidas y las ventanas demasiado grandes producen `RangeError`. Los mensajes indican la entrada o la opción afectada. Los arrays de entrada y el objeto de opciones nunca se modifican. Las constantes de estabilidad cero siguen disponibles para uso de referencia o UQI. Las comparaciones degeneradas con Weber pueden tener resultados indefinidos; Gaussian usa la regla por partes de los autores.

Para reproducir un resultado, registra la versión del paquete, los píxeles decodificados, las dimensiones, el algoritmo, la conversión a escala de grises, la ventana, las constantes de estabilidad, la profundidad de bits y la configuración de redimensionado o submuestreo. Para medir tiempos, mide varias comparaciones tras el calentamiento en el dispositivo de destino; el campo `performance` no es una medición trasladable a otros equipos.

Los dos algoritmos usan el tamaño de ventana pedido, también los tamaños pares.

Las comparaciones con Weber y ventanas grandes usan búferes de suma amplios, así que sus sumas no desbordan los enteros de 32 bits. Consulta las [notas de rendimiento](Performance.md).

## Perfil de referencia de los autores

Usa `{ ssim: 'gaussian' }` para reproducir la configuración de SSIM gaussiano de los autores. Selecciona `rgb2grayVersion: 'matlab'` y `downsample: 'wang'` salvo que los sustituyas de forma explícita. Weber mantiene sus propios valores predeterminados de preprocesado. Las ventanas gaussianas pares explícitas conservan el tamaño pedido. Consulta [Fidelidad a la referencia](Reference-fidelity.md) para ver el contrato numérico completo y las puntuaciones publicadas.
