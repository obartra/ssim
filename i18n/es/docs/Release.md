<!-- i18n source=2904321ba85d -->

# Publicar una versión de SSIM.js

La CI es de solo lectura y no puede publicar. Las versiones pasan por `.github/workflows/release.yml`, que solo se ejecuta cuando alguien lo lanza a mano desde la rama por defecto. Comprueba que la versión pedida coincide con la del repositorio, se niega a enviar una versión preliminar a `latest`, ejecuta todos los controles de [Validación](Validation.md) y después publica con procedencia mediante la publicación de confianza de npm. No existe ningún token de npm de larga duración.

## Antes de lanzarlo

1. Haz commit de la versión en `package.json` y de su entrada en el registro de cambios.
2. Ejecuta la comprobación local en seco. No hace ninguna petición de red y no publica nada:

   ```sh
   RELEASE_VERSION=<version> RELEASE_TAG=latest npm run release:check
   npm pack --dry-run
   ```

3. Revisa la lista de archivos empaquetados, los source maps, las declaraciones de tipos y los avisos de terceros.
4. Regenera cualquier informe cuyas entradas hayan cambiado: `npm run bundle:size`, `npm run benchmark:algorithms`, `npm run benchmark:libraries`, `npm run benchmark:accuracy`.

## Después de publicar

La página de npm muestra el README del tarball publicado, así que los cambios del README solo llegan a npm con una nueva versión. Las imágenes del README se cargan desde la rama `master`, así que fusiona antes de publicar.

## Configuración inicial

- El entorno `npm` de GitHub está restringido a `master`. El flujo de trabajo también comprueba que se ejecuta en la rama por defecto y exige una versión y una etiqueta de distribución explícitas.
- La publicación de confianza de npm está configurada para el propietario `obartra`, el repositorio `ssim`, el flujo de trabajo `release.yml` y el entorno `npm`. Necesita npm 11.5.1 o posterior y Node 22.14 o posterior; la protección local comprueba la versión de la CLI. Consulta [la publicación de confianza de npm](https://docs.npmjs.com/trusted-publishers/).
- La plantilla opcional de revisores en `.github/release-environment.json` añade a `obartra` como revisor con la autorrevisión permitida. Con un revisor obligatorio, una versión lanzada espera la aprobación antes de que se ejecuten sus comprobaciones y su publicación.
