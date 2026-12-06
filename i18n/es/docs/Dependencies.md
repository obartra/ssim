<!-- i18n source=550eca194319 -->

# Dependencias

El paquete publicado no tiene dependencias en tiempo de ejecución. Todo lo que aparece en esta página sirve para compilar, probar o medir la biblioteca. Nada de ello se incluye en el tarball de npm, y `npm run test:package` lo comprueba.

## Herramientas de desarrollo

El paquete raíz tiene catorce dependencias de desarrollo: TypeScript y typescript-eslint, ESLint, Prettier, esbuild, Playwright, Canvas, marked y highlight.js para el sitio, y dos compilaciones de referencia fijadas de SSIM.js para las comprobaciones de regresión.

- Canvas decodifica las imágenes de prueba JPEG, GIF y BMP incluidas en el repositorio. Con un solo decodificador, los píxeles detrás de cada puntuación registrada no cambian.
- TypeScript se mantiene en 6.0.3. typescript-eslint 8.74.0 admite TypeScript por debajo de 6.1.
- `@types/node` se mantiene en la línea de Node 22, así que las declaraciones se comprueban con el entorno de ejecución mínimo admitido. Las pruebas también se ejecutan en Node 24 y 26.

`npm audit` no informó de vulnerabilidades conocidas en el lockfile raíz el 2026-12-05.

## Bibliotecas de comparación

Las demás bibliotecas se instalan solo en paquetes privados con sus propios lockfiles.

| Carpeta                   | Contiene                                                                                          | Lo usa                                                            |
| ------------------------- | ------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| `benchmarks/libraries`    | Otras bibliotecas SSIM, y SSIM.js 3.5.0 y 4.0.1                                                   | La [comparación de velocidad](Comparison.md) y la zona de pruebas |
| `benchmarks/competitors`  | Bibliotecas SSIM y de diferencias de píxeles para los informes registrados de precisión y tiempos | [Fidelidad a la referencia](Reference-fidelity.md)                |
| `benchmarks/applications` | ODiff 4.5.0, Resemble.js 5.0.0 y looks-same 10.0.1                                                | [Estudio de aplicaciones](Applications.md)                        |

`npm audit` no informó de vulnerabilidades conocidas en `benchmarks/libraries` el 2026-12-05.
Las otras dos carpetas registran sus auditorías junto a sus resultados:
[competitors](benchmarks/dependency-audit.json),
[applications](../benchmarks/applications/results/dependency-audit.json).

## Entornos de Python opcionales

Dos entornos de Python fijados dan soporte a los scripts de investigación. Ninguno hace falta para compilar, probar o usar la biblioteca.

- `generate/reference-requirements.txt`: NumPy, SciPy y xlrd, para exportar los archivos de puntuaciones de los autores y analizar la concordancia con las valoraciones humanas.
- `benchmarks/competitors/python-requirements.txt`: filtros científicos independientes que se usan como comprobación cruzada.

No hace falta ninguna cadena de herramientas de Rust, Go ni WebAssembly para compilar o usar SSIM.js.
