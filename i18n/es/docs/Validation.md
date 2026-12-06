<!-- i18n source=e7a958bb10ff -->

# Cómo se comprueba SSIM.js

Cada versión pasa los mismos controles. Cada uno de los siguientes indica con qué se compara y cómo ejecutarlo.

## Puntuaciones publicadas

`npm run validate:reference` puntúa todos los pares de imágenes para los que los autores de SSIM publicaron resultados: 982 registros de LIVE y 185 imágenes de IVC. Las 1,167 puntuaciones de Gaussian deben coincidir con los valores publicados con un margen de 10<sup>−10</sup>. El máximo medido es 8.17 × 10<sup>−14</sup>. Los hashes de los archivos de origen y el orden de las valoraciones se verifican antes de decodificar ninguna imagen. [Fidelidad a la referencia](Reference-fidelity.md) describe el método y enlaza el informe sin procesar.

## Fórmulas independientes

La suite de pruebas unitarias obtiene los valores esperados sin usar la biblioteca:

- Una imagen constante tiene un término de luminancia de forma cerrada. Se comprueba con ventanas pequeñas y con ventanas de 181, 182 y 256 píxeles, donde las sumas amplias corren riesgo de desbordamiento.
- Un tablero de ajedrez con el contraste invertido tiene una puntuación negativa que se puede obtener a mano. Se comprueba en cada posición del mapa con ventanas gaussianas pares e impares.
- Los momentos locales se recalculan directamente para cada ventana y se comparan con las implementaciones separable y de sumas móviles, con entradas fraccionarias e imágenes rectangulares.
- La conversión empaquetada a escala de grises se comprueba con los 16,777,216 colores RGB.

`npm test` ejecuta 89 pruebas. `npm run test:coverage` exige un 100% de cobertura de líneas, ramas y funciones del núcleo, medida por V8 sobre los archivos compilados.

## Corpus de regresión de Weber

`npm run validate:corpus` compara las puntuaciones de Weber y los mapas completos con una compilación de referencia fijada sobre pares de imágenes indexados, con un margen de 10<sup>−12</sup>. La CI ejecuta un conjunto estratificado de 269 pares. El flujo de publicación añade `--all-live` y ejecuta los 1,201: 982 de LIVE, 195 de IVC y 24 pares de distintas proporciones, 190,615,194 valores de mapa en total. Las mayores diferencias medidas son 2.2 × 10<sup>−16</sup> en un valor del mapa y 1.8 × 10<sup>−14</sup> en una puntuación media. El comando se niega a escribir un informe si el bundle compilado cambia mientras se ejecuta.

## Navegadores

`npm run test:browser` ejecuta las compilaciones ESM y de script en Chromium, Firefox y WebKit mediante Playwright. Las puntuaciones y los mapas completos deben coincidir entre motores con un margen de 10<sup>−12</sup>. La misma ejecución lanza tal cual los ejemplos de navegador, de worker y de carga de la guía. WebKit es el motor de Safari, no Safari: `npm run test:safari` controla Safari en macOS, y la CI lo ejecuta allí.

## El paquete publicado

`npm run test:package` empaqueta la biblioteca, instala el tarball en un proyecto vacío y la importa como ESM, como CommonJS y a través de un bundler. También ejecuta tal cual el inicio rápido del README. La CI lo repite en Node 22, 24 y 26, y en Windows y macOS.

## Informes

Los scripts que escriben cifras en la documentación recalculan primero cada mediana y cada agregado a partir de las muestras sin procesar, y se detienen si el bundle, las entradas o el arnés de pruebas cambiaron desde la ejecución. Las pruebas alteran a propósito informes registrados, quitando muestras, cambiando hashes y relajando tolerancias, y exigen que se rechace cada informe alterado.

## El sitio

`npm run test:site` compila todas las páginas, comprueba cada enlace, ancla y recurso local, y después maneja en un navegador la zona de pruebas, el explorador, la tabla de precisión y la comparación de velocidad. `npm run test:demo` ejecuta el worker de medición sobre el bundle compilado.

## Ejecutar todo

```sh
npm ci
npm run lint
npm run build
npm run typecheck
npm test
npm run test:coverage
npm run test:package
npx playwright install --with-deps chromium firefox webkit
npm run test:browser
npm run test:site
```
