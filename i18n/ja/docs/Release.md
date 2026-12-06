<!-- i18n source=2904321ba85d -->

# SSIM.js のリリース

CI は読み取り専用で、公開はできません。リリースは `.github/workflows/release.yml` で行います。このワークフローは、デフォルトブランチから手動で実行した場合にだけ動きます。指定したバージョンがコミット済みのバージョンと一致するかを確認し、プレリリースを `latest` に送ることを拒否し、[検証](Validation.md)のすべてのゲートを実行してから、npm の信頼できる公開 (trusted publishing) を通じて来歴付きで公開します。長期間有効な npm トークンは存在しません。

## 実行する前に

1. `package.json` のバージョンと、その変更履歴のエントリーをコミットします。
2. ローカルでドライチェックを実行します。ネットワークへのリクエストは行わず、何も公開しません。

   ```sh
   RELEASE_VERSION=<version> RELEASE_TAG=latest npm run release:check
   npm pack --dry-run
   ```

3. パックされたファイルの一覧、ソースマップ、型宣言、サードパーティーの表示を確認します。
4. 入力が変わったレポートを再生成します：`npm run bundle:size`、`npm run benchmark:algorithms`、`npm run benchmark:libraries`、`npm run benchmark:accuracy`。

## 公開した後

npm のページには公開された tarball の README が表示されるため、README の変更が npm に反映されるのはリリースしたときだけです。README の画像は `master` ブランチから読み込まれるため、公開する前にマージしてください。

## 初回のみの設定

- GitHub の `npm` 環境は `master` に限定しています。ワークフローは、デフォルトブランチで実行されていることも確認し、バージョンとディストリビューションタグの明示を必須とします。
- npm の信頼できる公開は、オーナー `obartra`、リポジトリ `ssim`、ワークフロー `release.yml`、環境 `npm` に対して設定しています。npm 11.5.1 以降と Node 22.14 以降が必要です。ローカルのガードが CLI のバージョンを確認します。[npm trusted publishing](https://docs.npmjs.com/trusted-publishers/) を参照してください。
- `.github/release-environment.json` にある任意のレビュアーテンプレートは、`obartra` をセルフレビューを許可したレビュアーとして追加します。必須のレビュアーがいる場合、実行したリリースは承認を待ってから確認と公開を行います。
