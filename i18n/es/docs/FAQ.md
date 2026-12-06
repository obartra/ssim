<!-- i18n source=093d8dd76a5d -->

# Preguntas frecuentes

## ¿Qué versión describe esta guía?

SSIM.js 5. Gaussian es el algoritmo predeterminado y Weber es la alternativa. Si vas a actualizar, lee la [guía de actualización](Migration.md).

## ¿Qué entrada acepta SSIM.js?

Dos objetos RGBA decodificados con `width`/`height` enteros positivos e iguales, y exactamente `width * height * 4` bytes en `data`. Funcionan `ImageData` del navegador, `Uint8Array`, `Uint8ClampedArray` y `Buffer` de Node. Decodifica primero los archivos o las URL; la comparación en sí es síncrona. Consulta los [ejemplos de carga de imágenes](Node-and-Browsers.md).

El canal alfa se ignora. Si importa cómo se ve la transparencia, compón las imágenes transparentes sobre el mismo fondo antes de compararlas. Aplica la misma orientación, el mismo tratamiento del color y las mismas dimensiones a las dos imágenes. La biblioteca no las alinea ni las redimensiona.

## ¿Qué algoritmo elijo?

| Objetivo                                                                 | Selección                       |
| ------------------------------------------------------------------------ | ------------------------------- |
| Coincidir con las puntuaciones publicadas por los autores                | `ssim(a, b)`, el predeterminado |
| Dedicar menos tiempo a cada comparación y aceptar puntuaciones distintas | `{ ssim: 'weber' }`             |

Weber tarda el 35% del tiempo de Gaussian y sus puntuaciones difieren de las publicadas en 0.024 de media. [Algoritmos](Algorithms.md) tiene todas las cifras, incluida la concordancia con las valoraciones humanas; [Fidelidad a la referencia](Reference-fidelity.md) tiene la configuración exacta.

## ¿El paquete de npm incluye una CLI para archivos de imagen?

El manifiesto del paquete actual no expone ninguna CLI de carga de imágenes. Usa el ejemplo ejecutable para archivos en Node de [Node y navegadores](Node-and-Browsers.md). Los comandos `research` y de validación del repositorio son herramientas de desarrollo y reproducción, no una API pública alternativa para cargar imágenes.

## ¿Dónde está el mapa local?

El resultado predeterminado contiene la puntuación media. Pide `{ map: true }` para incluir `ssim_map`. Todas las ventanas locales necesarias siguen contribuyendo cuando solo pides la puntuación; es una decisión sobre la salida y la memoria reservada, no un algoritmo de SSIM disperso ni aproximado.

## ¿La puntuación es un porcentaje? ¿Puede ser negativa?

SSIM es una medida de similitud, no un porcentaje ni una probabilidad. Una covarianza negativa puede dar puntuaciones negativas; un tablero de ajedrez con el contraste invertido es un ejemplo analítico. No limites los valores devueltos antes de la validación numérica. En general, una puntuación media más alta indica más similitud con la configuración elegida.

No existe un umbral universal de aprobado o suspenso. Calíbralo con ejemplos representativos y con los tipos de cambio que tu aplicación considera aceptables.

## ¿Una puntuación de 1 demuestra que todos los píxeles son idénticos?

No. El canal alfa se ignora; colores distintos pueden dar la misma luminancia; el submuestreo y la selección de ventanas pueden ocultar diferencias locales. Otras bibliotecas también pueden usar otras reglas de agregación. Si necesitas igualdad exacta byte a byte, compara directamente los búferes decodificados. SSIM responde a una pregunta de similitud estructural.

## ¿mssim significa SSIM multiescala?

No. El campo `mssim` del resultado es la **media de las puntuaciones SSIM locales**. No es MS-SSIM, el algoritmo multiescala, que es otro distinto. Los archivos de investigación sobre MS-SSIM e IW-SSIM de este repositorio no añaden esos algoritmos a la API en tiempo de ejecución.

## ¿maxSize limita las dos dimensiones de la imagen?

No. Con el submuestreo automático, el paso se basa en la dimensión más corta; `maxSize` es un parámetro de escala, no una garantía sobre el tamaño de salida. Una imagen de 512×512 con `maxSize: 256` usa un paso de 2, conserva 256×256 muestras y da un mapa de 246×246 con una ventana densa de 11 píxeles. Una imagen de 256×1024 usa un paso de 1 y conserva sus dimensiones. Usa `downsample: false` para conservar todas las muestras de la entrada, a cambio del trabajo adicional.

## ¿Por qué una imagen pequeña lanza RangeError?

Las ventanas de Gaussian y de Weber deben caber después del submuestreo. Los dos algoritmos conservan los tamaños pares que pidas. Consulta [Uso](Usage.md) para ver las reglas de validación.

## ¿Por qué los navegadores o los decodificadores dan puntuaciones distintas?

Compara primero los bytes RGBA decodificados y después la versión del paquete, el perfil, la escala de grises, el submuestreo y la configuración de la ventana. La gestión del color, la orientación y la composición del canal alfa pueden cambiar las entradas. Compartir una imagen de prueba ya decodificada aísla la biblioteca de las diferencias entre decodificadores.

## ¿Hace falta WASM o un ejecutable nativo?

No. La biblioteca es JavaScript síncrono sin dependencias en tiempo de ejecución. Las pruebas propias con WASM y Go que se midieron quedaron fuera porque no justificaban su distribución. Eso no demuestra que cualquier diseño posible con WASM sea más lento. Las comparaciones SIMD externas tienen otros contratos de precisión y de salida. Consulta [Rendimiento](Performance.md).

## ¿Cómo mantengo fluida una interfaz en el navegador?

Ejecuta las comparaciones grandes en un worker. La carga y la decodificación pueden ser asíncronas, pero `ssim` es síncrono. El [ejemplo con worker](Node-and-Browsers.md#browser-worker) saca la comparación del hilo principal. El resultado `performance` son milisegundos transcurridos aproximados, no una garantía de rendimiento trasladable a otros equipos.

## ¿Qué navegadores se admiten?

Los navegadores evergreen: las versiones estables actual y anterior de Chrome, Edge, Firefox y Safari. La compilación es ES2022 y los navegadores más antiguos no se prueban.

La CI ejecuta las compilaciones ESM y de script en las versiones actuales de Chromium, Firefox y WebKit mediante Playwright, y en Safari en macOS. Consulta [Cómo se comprueba SSIM.js](Validation.md#browsers).
