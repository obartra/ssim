<!-- i18n source=f9f8eb0d1b14 -->

# Aplicaciones medidas más allá de una única puntuación de calidad

Este es un estudio exploratorio local del proyecto SSIM.js: 704 pares de imágenes, 16 mediciones y una regla de aplicación de dos umbrales, con tres llamadas repetidas por herramienta. Pone a prueba políticas operativas y cambios insertados a propósito, no nuevas valoraciones humanas. La ecuación SSIM canónica de la referencia de los autores, la puntuación, los valores por defecto y las dependencias para quien usa la biblioteca no cambian.

Medido el 2026-11-29T22:42:53.324Z; Node v24.22.3, AMD EPYC 9V74 80-Core Processor, Canvas 3.2.3. Los nuevos comparadores privados son ODiff 4.5.0, Resemble.js 5.0.0 y looks-same 10.0.1. La dependencia opcional y obsoleta de Resemble en Canvas se sustituye por la versión compatible 3.2.3; esa sustitución forma parte del lock registrado.

## Lo que respaldan las mediciones

- **Diagnóstico regional de capturas de pantalla:** con la política de capturas sin pérdida, la media por defecto detecta 40/112 cambios insertados; SSIM regional de 16×16 detecta 96/112. Sus falsas alarmas en evaluación son 0/32 y 0/32, respectivamente. Son resultados condicionados a interfaces generadas, no una afirmación sobre la detección de defectos en navegadores reales.
- **Un control de color aparte:** SSIM regional más RGB regional detecta 112/112 con 0/32 falsas alarmas. Los cambios con la misma luminancia redondeada muestran por qué SSIM de luminancia por sí solo no puede garantizar la fidelidad del color.
- **Verificación de duplicados en miniaturas alineadas:** el AUROC de evaluación del valor por defecto es 1.000. Con su umbral calibrado de forma independiente, rechaza 24/24 pares de imágenes no relacionadas y rechaza por error 0/72 transformaciones de la misma fuente. No es una búsqueda de duplicados invariante al recorte, semántica ni sobre índices grandes.
- **Selección de compresión:** se pueden minimizar los bytes reales de un JPEG sujetos a un objetivo de SSIM que elige quien llama. El ahorro medido más abajo establece un compromiso de ingeniería, no la aceptabilidad para una persona ni la superioridad sobre otra métrica perceptual.

Las herramientas dedicadas de píxeles y el control RGB regional también detectan los 112 defectos de la política estricta sin falsas alarmas en evaluación. En este piloto, el híbrido no detecta nada más que el RGB regional por sí solo. Estos resultados justifican diagnósticos útiles, no una afirmación de superioridad de SSIM.

![Pruebas verificadas en origen de icono ausente, color con igual luminancia y marca diminuta](assets/application-probes.png)

## Política de capturas, agrupación y calibración

Treinta y dos capturas de pantalla de origen, generadas de forma independiente, usan texto, paneles, botones de color e iconos a 320×240 o 768×512. Las diez variantes de una misma fuente se mantienen juntas: 16 fuentes calibran los umbrales y otras 16 fuentes distintas los evalúan. Comparten una familia de renderizado sintética y una pila de fuentes tipográficas fija; no se asumen etiquetas de sitios reales ni de varios navegadores.

Para cada métrica continua, la calibración toma la mayor puntuación de daño entre las variantes de calibración aceptadas y marca las puntuaciones estrictamente mayores. Esto garantiza cero falsas alarmas en calibración, no cero falsas alarmas en evaluación. Ninguna etiqueta de evaluación ajusta los umbrales. El adaptador de looks-same solo devuelve igualdad, así que su decisión booleana se evalúa directamente en lugar de aplicar a un booleano un umbral aprendido sin sentido. Sus errores de calibración siguen en los resultados sin procesar. El híbrido aplica un OR a dos umbrales calibrados por separado, SSIM regional y RGB regional; no es una puntuación SSIM nueva.

### Política de capturas sin pérdida

Acepta copias exactas y ruido de redondeo determinista de ±1 por canal. Rechaza las siete clases de defectos insertados. JPEG queda fuera de esta política. La evaluación tiene 112 pares con defecto y 32 pares aceptados.

| Método                                 | AUROC de evaluación | Cambios detectados / insertados | Falsas alarmas / pares aceptados |
| -------------------------------------- | ------------------: | ------------------------------: | -------------------------------: |
| **SSIM.js Gaussian por defecto**       |               0.714 |                  40/112 (35.7%) |                      0/32 (0.0%) |
| Media de SSIM.js a resolución completa |               0.643 |                  40/112 (35.7%) |                      1/32 (3.1%) |
| SSIM regional, 16×16                   |               0.893 |                  96/112 (85.7%) |                      0/32 (0.0%) |
| SSIM regional, 32×32                   |               0.893 |                  96/112 (85.7%) |                      0/32 (0.0%) |
| Peor ventana SSIM individual           |               0.893 |                  96/112 (85.7%) |                      1/32 (3.1%) |
| SSIM.js Weber                          |               0.732 |                  56/112 (50.0%) |                      0/32 (0.0%) |
| BlazeDiff JS Gaussian                  |               0.786 |                  56/112 (50.0%) |                      0/32 (0.0%) |
| BlazeDiff Rust Gaussian                |               0.786 |                  56/112 (50.0%) |                      0/32 (0.0%) |
| pixelmatch                             |               1.000 |                112/112 (100.0%) |                      0/32 (0.0%) |
| RMSE RGB global                        |               0.964 |                 104/112 (92.9%) |                      0/32 (0.0%) |
| RMSE RGB regional                      |               1.000 |                112/112 (100.0%) |                      0/32 (0.0%) |
| Resemble.js                            |               1.000 |                112/112 (100.0%) |                      0/32 (0.0%) |
| looks-same (decisión fija por defecto) |               1.000 |                112/112 (100.0%) |                      0/32 (0.0%) |
| ODiff                                  |               1.000 |                112/112 (100.0%) |                      0/32 (0.0%) |
| **SSIM regional + control RGB**        |    — (dos umbrales) |                112/112 (100.0%) |                      0/32 (0.0%) |

Los recuentos por clase de abajo muestran **marcados / total**. Marcar un cambio insertado es un acierto; marcar una alteración tolerable es una falsa alarma. Ningún método gana puntos solo por una similitud alta del fotograma completo.

| Cambio insertado / alteración tolerable | **SSIM.js Gaussian por defecto** | SSIM regional, 16×16 | RMSE RGB regional | **SSIM regional + control RGB** | pixelmatch | ODiff | looks-same (decisión fija por defecto) |
| --------------------------------------- | -------------------------------: | -------------------: | ----------------: | ------------------------------: | ---------: | ----: | -------------------------------------: |
| identical                               |                             0/16 |                 0/16 |              0/16 |                            0/16 |       0/16 |  0/16 |                                   0/16 |
| rounding-noise                          |                             0/16 |                 0/16 |              0/16 |                            0/16 |       0/16 |  0/16 |                                   0/16 |
| missing-icon                            |                             0/16 |                16/16 |             16/16 |                           16/16 |      16/16 | 16/16 |                                  16/16 |
| missing-text                            |                             8/16 |                16/16 |             16/16 |                           16/16 |      16/16 | 16/16 |                                  16/16 |
| moved-button                            |                             8/16 |                16/16 |             16/16 |                           16/16 |      16/16 | 16/16 |                                  16/16 |
| color-only                              |                             0/16 |                 0/16 |             16/16 |                           16/16 |      16/16 | 16/16 |                                  16/16 |
| border-line                             |                             8/16 |                16/16 |             16/16 |                           16/16 |      16/16 | 16/16 |                                  16/16 |
| tiny-mark                               |                             0/16 |                16/16 |             16/16 |                           16/16 |      16/16 | 16/16 |                                  16/16 |
| blur                                    |                            16/16 |                16/16 |             16/16 |                           16/16 |      16/16 | 16/16 |                                  16/16 |

### Política de capturas más tolerante

Acepta también JPEG con calidad .99 como alteración tolerable, tanto en calibración como en evaluación. Esto pide a propósito al detector que tolere artefactos del códec mientras detecta ediciones pequeñas; algunas aplicaciones rechazarían esa política. La evaluación tiene 112 pares con defecto y 48 pares aceptados. El valor por defecto detecta 40/112 y la regla regional de 16×16 detecta 96/112. Un cambio de política puede invertir o debilitar una ventaja aparente.

| Método                                 | AUROC de evaluación | Cambios detectados / insertados | Falsas alarmas / pares aceptados |
| -------------------------------------- | ------------------: | ------------------------------: | -------------------------------: |
| **SSIM.js Gaussian por defecto**       |               0.762 |                  40/112 (35.7%) |                      0/48 (0.0%) |
| Media de SSIM.js a resolución completa |               0.714 |                  40/112 (35.7%) |                      1/48 (2.1%) |
| SSIM regional, 16×16                   |               0.881 |                  96/112 (85.7%) |                      0/48 (0.0%) |
| SSIM regional, 32×32                   |               0.881 |                  96/112 (85.7%) |                      0/48 (0.0%) |
| Peor ventana SSIM individual           |               0.881 |                  96/112 (85.7%) |                      1/48 (2.1%) |
| SSIM.js Weber                          |               0.774 |                  56/112 (50.0%) |                      0/48 (0.0%) |
| BlazeDiff JS Gaussian                  |               0.833 |                  56/112 (50.0%) |                      0/48 (0.0%) |
| BlazeDiff Rust Gaussian                |               0.833 |                  56/112 (50.0%) |                      0/48 (0.0%) |
| pixelmatch                             |               0.988 |                 104/112 (92.9%) |                      0/48 (0.0%) |
| RMSE RGB global                        |               0.952 |                 104/112 (92.9%) |                      0/48 (0.0%) |
| RMSE RGB regional                      |               1.000 |                112/112 (100.0%) |                      0/48 (0.0%) |
| Resemble.js                            |               1.000 |                112/112 (100.0%) |                      0/48 (0.0%) |
| looks-same (decisión fija por defecto) |               0.833 |                112/112 (100.0%) |                    16/48 (33.3%) |
| ODiff                                  |               0.984 |                 104/112 (92.9%) |                      0/48 (0.0%) |
| **SSIM regional + control RGB**        |    — (dos umbrales) |                112/112 (100.0%) |                      0/48 (0.0%) |

## Verificación de casi duplicados alineados

Usa las primeras 24 fotografías de referencia de LIVE existentes, ordenadas y redimensionadas a 320×240. Doce fuentes calibran y otras doce fuentes distintas evalúan. Las variantes de la misma fuente son copias, JPEG .85/.55, desenfoque de 3×3, un desplazamiento de un píxel y un redimensionado de ida y vuelta al 75%. Los negativos son otras dos fotografías de la misma partición. Ninguno de los dos lados de un negativo entra en la partición contraria. La procedencia de la fuente define la tarea; son negativos limitados a propósito, no negativos difíciles de imágenes parecidas sacados de una colección en producción. Más daño significa “fuente distinta”.

| Método                                 | AUROC de evaluación | Cambios detectados / insertados | Falsas alarmas / pares aceptados |
| -------------------------------------- | ------------------: | ------------------------------: | -------------------------------: |
| **SSIM.js Gaussian por defecto**       |               1.000 |                  24/24 (100.0%) |                      0/72 (0.0%) |
| Media de SSIM.js a resolución completa |               1.000 |                  24/24 (100.0%) |                      0/72 (0.0%) |
| SSIM regional, 16×16                   |               0.972 |                    3/24 (12.5%) |                      2/72 (2.8%) |
| SSIM regional, 32×32                   |               0.985 |                   22/24 (91.7%) |                      1/72 (1.4%) |
| Peor ventana SSIM individual           |               0.979 |                     0/24 (0.0%) |                      1/72 (1.4%) |
| SSIM.js Weber                          |               1.000 |                  24/24 (100.0%) |                      0/72 (0.0%) |
| BlazeDiff JS Gaussian                  |               1.000 |                  24/24 (100.0%) |                      0/72 (0.0%) |
| BlazeDiff Rust Gaussian                |               1.000 |                  24/24 (100.0%) |                      0/72 (0.0%) |
| pixelmatch                             |               1.000 |                  24/24 (100.0%) |                      0/72 (0.0%) |
| RMSE RGB global                        |               1.000 |                  24/24 (100.0%) |                      0/72 (0.0%) |
| RMSE RGB regional                      |               1.000 |                  24/24 (100.0%) |                      0/72 (0.0%) |
| Resemble.js                            |               1.000 |                  24/24 (100.0%) |                      0/72 (0.0%) |
| looks-same (decisión fija por defecto) |               0.583 |                  24/24 (100.0%) |                    60/72 (83.3%) |
| ODiff                                  |               1.000 |                  24/24 (100.0%) |                      0/72 (0.0%) |
| **SSIM regional + control RGB**        |    — (dos umbrales) |                  24/24 (100.0%) |                      2/72 (2.8%) |

La mayoría de las métricas continuas, incluido el error RGB simple, también separan sin fallos estos negativos sencillos de fotos no relacionadas. Este piloto demuestra que la tarea es viable, pero no muestra ninguna ventaja propia de SSIM. Respalda evaluar SSIM como verificador final tras una etapa barata de búsqueda por hash o por embeddings. No mide la búsqueda, el coste del índice de candidatos, contenido rotado o recortado, capturas independientes ni equivalencia semántica. El comportamiento ante la alineación de un píxel y el remuestreo sigue dependiendo de cada tarea.

## Selección de tamaño JPEG / calidad estructural

Codifica cada una de las 24 miniaturas con ocho ajustes de calidad fijos, las decodifica y las compara con el original usando SSIM por defecto de la referencia de los autores. Elige el archivo codificado real más pequeño entre los candidatos que cumplen cada objetivo. Los bytes de partida salen del mismo codificador con calidad .99; decodificar y codificar no cuentan como ejecución de SSIM. Se inspecciona cada candidato en lugar de suponer que las puntuaciones crecen de forma monótona con la calidad del codificador.

| Objetivo de SSIM canónico | Fotos con algún ajuste que cumple | Mediana de bytes ahorrados frente a JPEG .99 | Mediana de calidad JPEG elegida |
| ------------------------- | --------------------------------: | -------------------------------------------: | ------------------------------: |
| 0.95                      |                             24/24 |                                        70.5% |                             0.8 |
| 0.99                      |                             24/24 |                                        38.2% |                            0.95 |

El objetivo es una restricción numérica que elige quien llama, no una etiqueta humana de aprobado o suspenso. Los resultados dependen del contenido, el codificador, el submuestreo de croma y el tamaño de la imagen; no establecen que un SSIM de .99 signifique “visualmente sin pérdida” ni protegen frente a cambios solo de color. Las comprobaciones de calidad de fotogramas de vídeo pueden reutilizar este patrón con fotogramas alineados, pero no se probaron el parpadeo temporal ni los códecs de vídeo.

## Cómo usar SSIM regional sin cambiar la métrica de referencia

Pide `ssim(a,b,{downsample:false,map:true})`. Conserva `.mssim` como el SSIM medio canónico. Aparte, inspecciona una media cuadrada deslizante sobre `.ssim_map`; la [implementación O(ancho × alto)](../benchmarks/applications/regions.mjs) del estudio encuentra la peor región de 16×16 o de 32×32. Su salida es un agregado de diagnóstico con otro método de agregación. No es el SSIM medio publicado por los autores.

Con la configuración de 11×11 a resolución completa que se usa aquí, una región del mapa que empieza en `(left,top)` con tamaño `w×h` cubre los píxeles de entrada `(left,top,w+10,h+10)`. Es la unión de esas ventanas locales, no una segmentación exacta del defecto. La región puede incluir píxeles sin cambios. Los mapas reducidos necesitan una correspondencia adicional de escala y origen; este estudio evita esa ambigüedad desactivando el escalado en los diagnósticos regionales.

Procesar la peor región evita que un defecto pequeño se diluya en todo el fotograma. A cambio, la sensibilidad a alteraciones tolerables y el tamaño de la región pasan a importar. El control RGB complementa al SSIM de luminancia y sigue siendo una regla de aplicación aparte. Estas pruebas ignoran el canal alfa; las entradas transparentes necesitan una política de composición definida. La alineación arbitraria, ignorar regiones dinámicas y la gestión del color no son propiedades automáticas de SSIM.

## Direcciones para métricas de calidad

El [estudio aparte de calidad multiescala fija y con color](Quality-directions.md) recalcula las predicciones sobre las 964 imágenes distorsionadas existentes con valoraciones humanas. Prueba otros algoritmos de forma explícita y mantiene intacto el contrato de SSIM canónico de esta biblioteca.

## Integridad de la medición y límites

Todas las herramientas reciben los mismos píxeles RGBA opacos; las API que aceptan imágenes codificadas reciben codificaciones PNG de esos píxeles. Las entradas y los búferes codificados tienen hash. Cada resultado debe ser finito e idéntico en las tres llamadas repetidas; las entradas se hashean antes y después. Los scripts de origen, el protocolo, los locks, el bundle actual y los binarios nativos se identifican por huella antes y después del estudio, y este generador de informes los vuelve a comprobar. El informe reconstruye de forma independiente los umbrales, las matrices de confusión y los AUROC a partir de las puntuaciones sin procesar de cada par, y verifica los agregados guardados. Siete pruebas de investigación comprueban empates de rango, ventanas deslizantes frente a rectángulos exhaustivos, puntuaciones negativas, ceguera al color, tratamiento de empates y separación de la calibración.

Los temporizadores miden ámbitos distintos. El núcleo de SSIM.js, pixelmatch y las demás API RGBA reciben píxeles decodificados. Resemble y looks-same decodifican PNG; ODiff además hace IPC local y escribe un PNG de diferencias temporal porque su API de servidor exige una salida. La codificación PNG queda fuera de todos los temporizadores de comparación. Tres repeticiones intercaladas son tiempos de diagnóstico, no mediciones de rendimiento en caliente con procesos independientes ni una clasificación justa de velocidad entre estos ámbitos. Para esas afirmaciones, usa [la medición controlada de bibliotecas](Comparison.md) y [las mediciones de Rust con pares cambiantes](Rust-changing-images.md).

El estudio es exploratorio y pequeño. Las etiquetas de defectos sintéticos no miden si una persona los nota, su gravedad, su accesibilidad ni su importancia funcional. Los umbrales no son valores por defecto universales. Estas plantillas no son una medición sobre aplicaciones reales sin modificar. Los resultados existentes de valoraciones humanas de LIVE/IVC siguen siendo una [evidencia](Reference-fidelity.md) aparte, igual que la [exploración de calidad aprendida](../benchmarks/applications/README.md#next-evidence).

## Reproducir

```sh
npm ci
npm run build
npm ci --prefix benchmarks/competitors
npm ci --prefix benchmarks/applications
node --test --experimental-test-isolation=none spec/research/applications.spec.mjs
node benchmarks/applications/study.mjs
node scripts/report-applications.mjs
node scripts/illustrate-applications.mjs
```

ODiff necesita el binario de su plataforma local compatible. Las rutas fijadas de la instantánea apuntan ahora a Linux x64; otras plataformas deben registrar sus rutas de enlace reales en lugar de fingir que existen resultados nativos. `--quick` es una ejecución de humo y no puede generar este informe. Los [pares sin procesar, umbrales, fallos y tiempos](../benchmarks/applications/results/study.json), la [política congelada](../benchmarks/applications/protocol.json) y la [construcción de los datos de prueba](../benchmarks/applications/fixtures.mjs) están en el repositorio. Nada de este estudio privado se distribuye con la biblioteca.
