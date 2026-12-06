<!-- i18n source=29c8286bd5a8 -->

# 2 枚の画像から始めます。

SSIM.js は位置のそろった画像どうしの構造を比較します。圧縮品質の測定、画像処理の変更の確認、スクリーンショットの差異の調査に使えます。

<div class="callout">SSIM を初めて使いますか。<a href="./#explorer">図で見る入門</a>を見てから、<a href="./playground.html">プレイグラウンド</a>でサンプルや自分の画像を試してください。画像はブラウザーの外に出ません。</div>

**すでに SSIM.js を使っていますか。** まず[アップグレードガイド](docs/Migration.md)を読んでください。変更前と変更後の例と、リリースごとの手順を載せています。

## インストール

```sh
npm install ssim.js
```

Node 22.14 以降、またはエバーグリーンブラウザー (Chrome、Edge、Firefox、Safari の現行と 1 つ前の安定版) が必要です。ビルドは ES2022 で、それより古いブラウザーではテストしていません。ランタイム依存関係はありません。ESM、CommonJS、TypeScript の型宣言を同梱しています。

## ブラウザーで使う

バンドラーを使う場合は、画像の URL やファイルを直接比較できます。

```js
import { compareImages } from 'ssim.js/browser'

const result = await compareImages('/before.png', '/after.png')
console.log(result.mssim)
```

`compareImages` は URL、`File`/`Blob` オブジェクト、`HTMLImageElement` を受け付けます。画像の寸法は一致している必要があります。クロスオリジンの URL には CORS の許可が必要です。

<details>
<summary>バンドラーを使わない場合</summary>

パッケージの `dist` ディレクトリをサイトと一緒に配信します。

```html
<script type="module">
  import { compareImages } from './dist/browser.mjs'
  const { mssim } = await compareImages('./before.png', './after.png')
  document.querySelector('#score').textContent = mssim
</script>
<p id="score"></p>
```

HTML をローカルファイルとして開くのではなく、HTTP サーバーを使ってください。

</details>

## Node.js で使う

コアはピクセルを扱います。ファイルを開くには、`sharp` などのデコーダーを別途インストールします。

```sh
npm install sharp
```

```js
import sharp from 'sharp'
import { ssim } from 'ssim.js'

async function pixels(file) {
  const { data, info } = await sharp(file)
    .rotate()
    .toColourspace('srgb')
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })
  return { width: info.width, height: info.height, data }
}

const [before, after] = await Promise.all([
  pixels('before.png'),
  pixels('after.png'),
])
console.log(ssim(before, after).mssim)
```

`compare.mjs` として保存し、`node compare.mjs` を実行します。この例は画像の向きを正規化しますが、リサイズ、トリミング、位置合わせは行いません。

<details>
<summary>ピクセルがすでにある場合は、コアを直接使います。</summary>

```js
import { ssim } from 'ssim.js'

const image = {
  width: 16,
  height: 16,
  data: new Uint8ClampedArray(16 * 16 * 4).fill(255),
}
console.log(ssim(image, image).mssim) // 1
```

ちょうど `width * height * 4` バイトの `{ width, height, data }` を渡します。`Uint8Array`、`Uint8ClampedArray`、Node の `Buffer`、ブラウザーの `ImageData` に対応しています。アルファは無視します。透明度が結果に関わる場合は、両方の画像を同じ背景に合成してください。

CommonJS の場合：`const { ssim } = require('ssim.js')`。

</details>

## 結果を読む

| フィールド    | 得られるもの                                                                                        |
| ------------- | --------------------------------------------------------------------------------------------------- |
| `mssim`       | 平均の構造的類似度。値が大きいほど似ており、同一の入力は 1 になります。負の値になることもあります。 |
| `performance` | 比較にかかった時間 (ミリ秒)。準備の時間を含み、画像のデコードは含みません。                         |
| `ssim_map`    | 類似度マップ。局所スコアで、`{ map: true }` を指定したときだけ返ります。                            |

スコアは**パーセントではなく**、どこでも通用する合否のしきい値もありません。しきい値は自分のアプリケーションの例を使って調整してください。平均が高くても、小さな編集が隠れていることがあります。そうした編集が重要な場合は、類似度マップかピクセル差分を使ってください。

## 局所的な違いを見つける

```js
const { mssim, ssim_map } = ssim(before, after, { map: true })
// ssim_map: { width, height, data } — scores in row-major order
```

既定では、比較の前に著者の自動スケール選択が実行されます。フル解像度の局所ウィンドウを使うには `{ map: true, downsample: false }` を指定します。ウィンドウは画像の内側に収まる必要があります。スコアを付けるのは完全なウィンドウだけなので、マップの寸法は入力の寸法と異なります。

<details>
<summary>どのアルゴリズムを選べばよいですか。</summary>

既定の Gaussian は著者の数値を返します。著者が公開した 1,167 件のスコアを 8.17 × 10<sup>−14</sup> 以内で再現します。スコアを公開済みの結果、他のツール、論文のしきい値と一致させる必要がある場合に選んでください。

Weber はその一致を手放す代わりに時間を短縮します。同じ画像ペアで、Gaussian の 35% の時間で済みます。スコアは公開値と平均 0.024、最大 0.154 異なるため、しきい値はそのまま使えません。画像品質の順位付けは、LIVE データセットでは Gaussian とほぼ同等 (スピアマン 0.947 対 0.948) で、IVC では劣ります (0.849 対 0.902)。

| アルゴリズム | 選ぶ場面                                     | 指定方法                        |
| ------------ | -------------------------------------------- | ------------------------------- |
| `gaussian`   | スコアを公開済みの結果と一致させる必要がある | `ssim(a, b)`                    |
| `weber`      | 一致よりも比較 1 回あたりの時間が重要        | `ssim(a, b, { ssim: 'weber' })` |

詳しい数値と測定方法は[アルゴリズム](docs/Algorithms.md)を参照してください。`mssim` は平均 SSIM を意味し、別のアルゴリズムである MS-SSIM とは異なります。

</details>

## さらに詳しく

- [API とすべてのオプション](docs/Usage.md)
- [ブラウザーのワーカー、読み込み、TypeScript](docs/Node-and-Browsers.md)
- [アップグレードガイド](docs/Migration.md)
- [実際の用途とうまくいかない例](docs/Applications.md)
- [よくある質問](docs/FAQ.md)
- [研究：結果の検証方法](research.md)

v5 の各リリースでの変更点は[変更履歴](CHANGELOG.md)を参照してください。
