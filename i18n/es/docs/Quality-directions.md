<!-- i18n source=f9ece808a7a4 -->

# ¿Puede otra métrica estructural ordenar mejor la calidad?

Este estudio ejecutó en local cuatro configuraciones fijas de métricas sobre los 964 registros de imágenes distorsionadas de LIVE/IVC que ya incluye este repositorio. Explora si la evaluación multiescala, el croma explícito y otra agregación justifican una métrica de calidad opcional aparte. No modifica la puntuación de la referencia de los autores de SSIM.js ni establece la conformidad matemática de una métrica nueva.

## Ordenación de calidad medida

Un Spearman más alto significa más acuerdo con las valoraciones humanas existentes en la ordenación. El DMOS de LIVE se invierte de signo; el MOS de IVC se usa tal cual. Son predicciones medidas y rangos recalculados, no correlaciones citadas por el autor de un paquete.

Correlaciones con todas las muestras disponibles, con la cobertura indicada para cada métrica:

| Métrica fija                      | Spearman en LIVE (registros) | Spearman en IVC (registros) |
| --------------------------------- | ---------------------------: | --------------------------: |
| SSIM.js Gaussian canónico         |               0.947904 (779) |              0.901820 (185) |
| BlazeDiff Rust MS-SSIM            |               0.950811 (779) |              0.859713 (185) |
| BlazeDiff Rust Lab / croma .25    |               0.922037 (779) |              0.825639 (185) |
| Mismo perfil Lab + agregación MAD |               0.927338 (758) |              0.851727 (185) |

El perfil MAD falla en 21 registros de LIVE. Para comparar los cuatro perfiles sobre los mismos registros, la tabla siguiente limita LIVE a los 758 registros en los que todos los perfiles son finitos. **La correlación canónica con todo LIVE sigue siendo 0.947904; el valor menor del subconjunto no es una regresión de la biblioteca.** Los intervalos bootstrap de más abajo se refieren a este subconjunto común.

| Métrica fija                      | Spearman en LIVE | Spearman en IVC |
| --------------------------------- | ---------------: | --------------: |
| SSIM.js Gaussian canónico         |         0.943774 |        0.901820 |
| BlazeDiff Rust MS-SSIM            |         0.946864 |        0.859713 |
| BlazeDiff Rust Lab / croma .25    |         0.915726 |        0.825639 |
| Mismo perfil Lab + agregación MAD |         0.927338 |        0.851727 |

| Conjunto de datos | Todos los registros | Registros finitos comunes | Grupos de contenido |
| ----------------- | ------------------: | ------------------------: | ------------------: |
| LIVE              |                 779 |                       758 |                  29 |
| IVC               |                 185 |                       185 |                  10 |

Salidas no finitas por perfil: SSIM.js Gaussian canónico: LIVE 0, IVC 0; BlazeDiff Rust MS-SSIM: LIVE 0, IVC 0; BlazeDiff Rust Lab / croma .25: LIVE 0, IVC 0; mismo perfil Lab + agregación MAD: LIVE 21, IVC 0. Dentro de cada conjunto de datos, las correlaciones usan el mismo subconjunto finito para los cuatro perfiles. La referencia canónica también se comprueba de forma independiente en cada registro original contra su valor publicado, y sus correlaciones con el conjunto completo coinciden con el informe de referencia anterior.

### Incertidumbre debida al contenido de origen

Quinientas muestras bootstrap emparejadas por contenido de origen, con semilla 20261129, dan estos intervalos descriptivos del 95% para la diferencia:

| Diferencia frente a SSIM canónico | Intervalo emparejado por contenido en LIVE | Intervalo emparejado por contenido en IVC |
| --------------------------------- | -----------------------------------------: | ----------------------------------------: |
| BlazeDiff Rust MS-SSIM            |                           -0.0004 a 0.0060 |                         -0.0863 a -0.0045 |
| BlazeDiff Rust Lab / croma .25    |                          -0.0344 a -0.0216 |                         -0.1396 a -0.0175 |
| Mismo perfil Lab + agregación MAD |                          -0.0229 a -0.0098 |                         -0.0868 a -0.0143 |

Estos intervalos dependen de las cuatro métricas fijas elegidas; no son intervalos simultáneos, nuevos juicios humanos ni una confirmación en un conjunto de datos nuevo. No se ajustó ninguna métrica ni se afinó ningún peso de croma ni parámetro de agregación después de ver esta ejecución. Las imágenes existentes de LIVE/IVC ya han orientado investigaciones anteriores, así que no pueden servir como confirmación externa sin tocar. Los recuentos de grupos de contenido, las exclusiones por valores no finitos y las predicciones sin procesar siguen visibles.

## Qué cambió exactamente entre perfiles

- **SSIM.js canónico:** el valor por defecto actual, Gaussian de los autores, sin cambios, recalculado para cada imagen y comprobado contra las medias publicadas con un margen de 1e-10.
- **Rust MS-SSIM fijado:** el valor por defecto público de cinco escalas de @blazediff/ssim-native 6.2.1, con su agregación por producto y sus pesos por defecto.
- **Lab/croma:** el pipeline perceptual del mismo paquete, color Lab explícito, peso de croma .25 y agregación por media; los demás ajustes son los valores por defecto públicos.
- **Lab/MAD:** el mismo perfil Lab/croma con agregación MAD y peso de desviación 1.

Los pipelines externos difieren en la preparación, la precisión, el tratamiento de la escala, la combinación de canales y la agregación. Una diferencia de correlación no se puede atribuir a un solo ajuste como efecto causal controlado. El peso de croma .25 es una elección exploratoria fija, no un valor recomendado ni calibrado de forma universal. Estas puntuaciones son algoritmos distintos y no pueden sustituir al SSIM medio de los autores afirmando resultados idénticos.

## Implicaciones para la biblioteca

Conserva el SSIM canónico y sus pruebas contra la referencia publicada como un contrato claro. Los diagnósticos regionales sobre el mapa ya ofrecen una mejora medible en la tarea de defectos locales insertados del [estudio de aplicaciones](Applications.md), sin cambiar los cálculos SSIM locales. También rinden peor que la media en la tarea construida de duplicados, así que las distintas políticas de aplicación deben seguir siendo explícitas.

Trata la calidad multiescala y con color como un algoritmo opcional aparte solo si compensa su coste en datos independientes y tiene una referencia matemática validada. Un criterio de adopción creíble incluye resultados por tipo de distorsión y validación por grupos de origen en KADID-10k o BAPPS; la mejora anterior del modelo aprendido en LIVE y su regresión en IVC ya muestran por qué optimizar para un solo corpus no basta. El rendimiento, la inicialización, el tamaño del bundle y el comportamiento con RGB, alfa y gestión del color deben medirse como llamadas públicas completas antes de publicar.

El núcleo que usa quien programa sigue siendo JavaScript sin dependencias. Este experimento no añadió ninguna dependencia nativa ni de Rust, ningún modelo aprendido, peso de croma, nueva agregación por defecto ni API pública. Los tiempos por llamada en los datos sin procesar incluyen llamadas completas con RGBA decodificado, pero son diagnósticos, no una comparación aislada de rendimiento. La [evidencia de rendimiento existente](Rust-changing-images.md) es aparte.

## Reproducir e inspeccionar

Usa las instalaciones existentes de la raíz y de los comparadores privados, y el entorno de análisis con NumPy/SciPy fijado en los [requisitos de referencia](../generate/reference-requirements.txt).

```sh
node benchmarks/applications/quality-variants.mjs
python scripts/analyze-application-quality.py
node scripts/report-application-quality.mjs
```

[Predicciones sin procesar, hashes codificados y decodificados y opciones fijas](../benchmarks/applications/results/quality-variants.json); [correlaciones y bootstrap emparejado](../benchmarks/applications/results/quality-analysis.json). Las fuentes y el binario nativo se hashean antes y después de la ejecución; la generación del informe los vuelve a verificar y recalcula Spearman en JavaScript de forma independiente frente a los resultados de SciPy. Usar los conjuntos de datos no añade esas imágenes a los paquetes de la biblioteca ni altera su procedencia.
