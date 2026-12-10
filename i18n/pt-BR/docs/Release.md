<!-- i18n source=2904321ba85d -->

# Publicar uma versão do SSIM.js

A CI é somente leitura e não consegue publicar. As versões saem por `.github/workflows/release.yml`, que só roda quando disparado manualmente a partir do branch padrão. Ele confere se a versão pedida coincide com a que está no commit, se recusa a enviar uma pré-versão para `latest`, executa todas as verificações de [Validação](Validation.md) e então publica com procedência por meio da publicação confiável do npm. Não existe token do npm de longa duração.

## Antes de disparar

1. Faça commit da versão em `package.json` e da entrada correspondente no changelog.
2. Rode a verificação local de teste. Ela não faz nenhuma requisição de rede e não publica nada:

   ```sh
   RELEASE_VERSION=<version> RELEASE_TAG=latest npm run release:check
   npm pack --dry-run
   ```

3. Revise a lista de arquivos empacotados, os source maps, as declarações de tipo e os avisos de terceiros.
4. Gere de novo qualquer relatório cujas entradas mudaram: `npm run bundle:size`, `npm run benchmark:algorithms`, `npm run benchmark:libraries`, `npm run benchmark:accuracy`.

## Depois de publicar

A página do npm mostra o README do tarball publicado, então as mudanças no README só chegam ao npm com uma nova versão. As imagens do README carregam a partir do branch `master`, então faça o merge antes de publicar.

## Configuração única

- O ambiente `npm` do GitHub é restrito a `master`. O workflow também confere se roda no branch padrão e exige uma versão e uma tag de distribuição explícitas.
- A publicação confiável do npm está configurada para o dono `obartra`, o repositório `ssim`, o workflow `release.yml` e o ambiente `npm`. Ela precisa do npm 11.5.1 ou posterior e do Node 22.14 ou posterior; a verificação local confere a versão da CLI. Veja [publicação confiável do npm](https://docs.npmjs.com/trusted-publishers/).
- O modelo opcional de revisor em `.github/release-environment.json` adiciona `obartra` como revisor, com autorrevisão permitida. Com um revisor obrigatório, uma versão disparada espera aprovação antes de as verificações e a publicação rodarem.
