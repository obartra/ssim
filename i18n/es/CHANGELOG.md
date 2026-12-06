<!-- i18n source=83cf28d2e2a5 -->

# Registro de cambios

La versión 5 devuelve SSIM.js al mantenimiento activo con dos objetivos: reproducir con
exactitud los resultados de referencia de los autores y ofrecer una alternativa rápida con
compensaciones documentadas con claridad.

## 5.0.1 — 2026-12-05

**Limpieza de algoritmos:** elimina los tres algoritmos heredados. Gaussian y Weber
conservan el comportamiento mejorado de 5.0.0.

### Dos algoritmos, con un propósito claro

- **Gaussian** sigue siendo el valor por defecto: úsalo para la fidelidad a la referencia SSIM de los autores.
- **Weber** sigue siendo la alternativa rápida con cajas densas: usa `{ ssim: 'weber' }`.
- **Se eliminaron `fast`, `original` y `bezkrovny`** de la opción pública de algoritmo,
  los tipos de TypeScript, los núcleos publicados y la zona de pruebas. Estas implementaciones
  históricas pasaron a 5.0.0 por error. Esta versión lo corrige dentro de la línea 5.x.

Pasar un algoritmo eliminado ahora lanza `TypeError`. Elige Gaussian o Weber y
recalibra los umbrales: los algoritmos no son intercambiables. Las opciones de
preprocesamiento independientes `downsample: 'fast'`, `downsample: 'original'` y
`rgb2grayVersion: 'original'` siguen admitidas.

### Más pequeño, sin cambiar los algoritmos que se conservan

- Gaussian y Weber conservan sus puntuaciones y mapas locales de 5.0.0. Las comparaciones
  exactas con el paquete 5.0.0 publicado cubren 108 combinaciones de algoritmos,
  tamaños de ventana, modos de escala de grises, submuestreo y salida de mapa.
- Quitar los núcleos sin uso reduce el núcleo ESM completo de **4.91 a
  3.92 KiB con gzip**. Las dos entradas públicas siguen sin dependencias en tiempo de ejecución.
- Las implementaciones históricas se mantienen fijadas como casos de prueba de investigación
  solo para desarrollo, de modo que las mediciones anteriores se pueden reproducir sin
  publicar esos algoritmos.

### Documentación y zona de pruebas

- Se restauraron las imágenes de comparación del README y se acortó el camino para empezar.
- La zona de pruebas interactiva pasa a estar primero en GitHub Pages, con una guía para
  desarrolladores, una introducción accesible y pruebas más detalladas de investigación y validación.
- El material útil de la wiki pasó al sitio web; las páginas antiguas de la wiki enlazan a
  sus sustitutas. Se añadió este registro de cambios para reunir los cambios de cada versión en un solo lugar.

### Migración

**Desde 5.0.0:** si usas el Gaussian por defecto o seleccionas Weber de forma explícita,
esta corrección no requiere cambios de código ni de umbrales. Sus puntuaciones y mapas
no cambian.

Si seleccionabas `fast`, `original` o `bezkrovny`, elige de forma explícita uno de los
algoritmos admitidos:

```js
// Before: a removed algorithm
ssim(before, after, { ssim: 'fast' })

// After: author-reference fidelity
ssim(before, after, { ssim: 'gaussian' })

// Or: the faster dense-box alternative
ssim(before, after, { ssim: 'weber' })
```

Los nombres eliminados ahora lanzan `TypeError`; no son alias. Vuelve a ejecutar
comparaciones representativas y recalibra los umbrales después de cambiar de algoritmo.
Mantén `map: true` si consumes un mapa local.

Las opciones de preprocesamiento `downsample: 'fast'`, `downsample: 'original'` y
`rgb2grayVersion: 'original'` siguen admitidas. No cambies el nombre de esas opciones.

### Más información

Consulta la [guía de migración](docs/Migration.md) y la [guía de algoritmos](docs/Algorithms.md).

## 5.0.0 — 2026-12-05

**Mejoras de los algoritmos y modernización.** Esta versión aún admitía los cinco
nombres de algoritmo; la eliminación de las tres opciones heredadas llegó en 5.0.1.
En la planificación inicial este trabajo se llamaba v4, pero npm ya tenía
4.0.0 y 4.0.1, ambas publicadas el 27 de diciembre de 2019, así que este trabajo se publicó como v5.
El paquete 3.5.0 se publicó después, el 12 de octubre de 2020; los números de versión por
sí solos no describen ese orden histórico de publicación. Los antiguos paquetes 4.x usaban
`fast` por defecto y no ofrecían el algoritmo Weber. Son independientes de la modernización
que en el traspaso se llamó originalmente “v4”.

### Fidelidad a la referencia y mejoras numéricas

- El **perfil Gaussian de referencia de los autores pasa a ser el valor por defecto**, en lugar
  de Weber. Se corrigió el origen histórico del submuestreo con cajas pares y se añadieron
  coeficientes de escala de grises compatibles con MATLAB para el pipeline de referencia.
- Se optimizó el filtrado gaussiano con filtrado simétrico y separable para ventanas impares
  y un núcleo directo para ventanas pares, conservando el tamaño de ventana solicitado.
- Se mejoró Weber con búferes amplios de momentos acumulados y agregación de filas compensada.
  Las sumas en Float64 corrigen el desbordamiento de enteros con signo de 32 bits en ventanas
  grandes y conservan su cuantización de momentos existente. Por ejemplo, una comparación de
  imágenes constantes con una ventana de 182×182 ahora devuelve aproximadamente **0.801893**,
  en lugar de **−0.000362**.
- Se validó el perfil de referencia con **1,167 puntuaciones LIVE/IVC publicadas**, con un
  error máximo de la puntuación media de **8.17e-14**, y se reprodujeron las correlaciones de
  rango de los autores con las valoraciones subjetivas. Son resultados de validación propios de
  esos conjuntos de datos, no una garantía de concordancia con las personas para cualquier imagen o aplicación.

### Cambios de API y de plataforma

- Devuelve **solo la puntuación por defecto**; pide `{ map: true }` para obtener un mapa SSIM local.
  Así se evita asignar un mapa completo cuando solo se necesita la puntuación media.
- Ofrece ESM, CommonJS, declaraciones de TypeScript y una compilación simple con global para el navegador.
  Las funciones auxiliares para cargar imágenes en el navegador están en la entrada separada `ssim.js/browser`.
- Requiere **Node 22.14+** o navegadores modernos. Se retiraron la carga AMD, las transformaciones
  para navegadores antiguos y las funciones auxiliares internas privadas.
- Valida las dimensiones de las imágenes, los búferes de bytes RGBA y las opciones antes de calcular;
  las entradas mal formadas y los valores no admitidos producen errores explícitos.
- Se sustituyeron las herramientas obsoletas de compilación y pruebas por una compilación moderna,
  pruebas nativas de Node, comprobaciones en navegadores y validación reproducible de compatibilidad
  y de referencia. Se restauró la publicación de versiones mediante GitHub Actions con procedencia de npm.

**Al actualizar desde 3.x:** las puntuaciones por defecto pueden cambiar. Selecciona Weber de forma
explícita para usar el pipeline por defecto anterior y añade `map: true` si consumes `ssim_map`.
Las correcciones de desbordamiento con ventanas grandes y el redondeo de coma flotante siguen
requiriendo atención al comparar resultados antiguos. Lee la [guía de migración](docs/Migration.md).

El paquete 5.0.0 inicial aún exponía cinco nombres de algoritmo. Su eliminación corresponde
a **5.0.1**, más arriba; no formaba parte de la API publicada de 5.0.0.

[Versión 5.0.0 publicada](https://github.com/obartra/ssim/releases/tag/v5.0.0)

### Migración

**Desde 3.5.0 / 3.x:** 5.0.0 mejora los algoritmos y moderniza la API.
**No** elimina `fast`, `original` ni `bezkrovny`; esas eliminaciones corresponden a
5.0.1. Revisa los cambios siguientes al adoptar las mejoras de 5.0.0.
**Desde las versiones históricas 4.0.0 / 4.0.1:** los cambios de plataforma, de mapa y
de entradas también se aplican, pero sigue las instrucciones específicas sobre algoritmos
de más abajo; esos paquetes tenían otro valor por defecto.

| Si tu aplicación…                           | Cambio que debes hacer                                                                                                                                                 |
| ------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Usa el algoritmo por defecto de 3.x         | Elige Gaussian para la fidelidad a la referencia de los autores y recalibra los umbrales, o selecciona Weber de forma explícita para el pipeline por defecto anterior. |
| Lee `result.ssim_map`                       | Pasa `{ map: true }`; ahora el valor por defecto devuelve solo la puntuación y el tiempo.                                                                              |
| Selecciona `fast`, `original` o `bezkrovny` | Sigue las instrucciones de 5.0.1 de arriba al instalar la versión v5 actual.                                                                                           |
| Se ejecuta en una plataforma antigua        | Actualiza a Node 22.14+ o a un navegador moderno. La salida ES2022 no es compatible con IE ni con cargadores AMD.                                                      |
| Importa funciones auxiliares privadas       | Importa desde `ssim.js` o `ssim.js/browser`; las importaciones privadas de `src/*` y las importaciones profundas sin extensión no están admitidas.                     |

#### Desde las versiones históricas 4.0.0 o 4.0.1

Los dos paquetes de 2019 usaban `fast` por defecto y solo admitían `fast`, `original` y
`bezkrovny`. Las tres opciones se mantuvieron en 5.0.0 y se eliminaron en 5.0.1. Elige
Gaussian (fidelidad a la referencia) o Weber (velocidad con cajas densas) y recalibra tus
umbrales. Weber no es una opción de compatibilidad con el antiguo valor por defecto de 4.x.

```js
// After upgrading an old 4.x consumer that needs a local map:
const result = ssim(before, after, { ssim: 'gaussian', map: true })
```

Esto conserva los campos de puntuación y mapa del resultado, no los valores numéricos del
algoritmo anterior. Para esta guía se inspeccionaron los puntos de entrada y los valores por
defecto publicados de 4.0.0 y 4.0.1; no se garantiza una paridad numérica general con esas versiones.

#### Mantener el pipeline y el mapa por defecto de 3.x

```js
import { ssim } from 'ssim.js'

// Before: 3.x selected Weber and returned a map by default.
const previous = ssim(before, after)

// After: choose both explicitly in v5.
const result = ssim(before, after, { ssim: 'weber', map: true })
console.log(result.mssim, result.ssim_map.data)
```

Si solo necesitas la media, omite `map: true`. Para adoptar el perfil Gaussian que
coincide con la investigación, usa `ssim(before, after)` y recalibra los umbrales con tus
propias imágenes. Las puntuaciones de Gaussian y de Weber no son intercambiables.

#### Comprobar entradas e importaciones

Pasa datos RGBA decodificados en un `Uint8Array`, un `Uint8ClampedArray` o un `Buffer` de Node,
con dimensiones enteras positivas y exactamente `width * height * 4` bytes.
Se rechazan los arrays simples, los archivos codificados usados como búferes de píxeles,
las opciones desconocidas y los valores numéricos no válidos. Las dos imágenes deben tener
las mismas dimensiones, y ambas dimensiones, después del submuestreo, deben ser al menos
`windowSize` (11 por defecto).

Las importaciones ESM y CommonJS siguen admitidas:

```js
import { ssim } from 'ssim.js' // ESM
// const { ssim } = require('ssim.js') // CommonJS
```

Para etiquetas script simples, `dist/ssim.web.js` expone `ssim.ssim(...)` como global;
sustituye la carga AMD por ese script o por una importación ESM. Las funciones auxiliares
para cargar imágenes en el navegador están disponibles por separado en `ssim.js/browser`.

#### Volver a comprobar las suposiciones numéricas

Weber seleccionado de forma explícita conserva el pipeline por defecto anterior, pero no promete paridad bit a bit
con todos los resultados de 3.x. Las sumas amplias corrigen el desbordamiento con ventanas
grandes (por ejemplo, una comparación de imágenes constantes con 182×182 pasa de aproximadamente
−0.000362 a 0.801893), y la agregación optimizada puede cambiar el redondeo del último bit.
El nuevo Gaussian por defecto también corrige el preprocesamiento de referencia y puede cambiar
las puntuaciones de forma apreciable. Valida los umbrales en lugar de suponer que los valores
anteriores siguen sirviendo.

Para desarrollar en el repositorio, usa `npm ci` en lugar de Yarn Classic, y los scripts actuales
de compilación y pruebas. Quienes usan el paquete publicado siguen sin dependencias en tiempo de ejecución.
