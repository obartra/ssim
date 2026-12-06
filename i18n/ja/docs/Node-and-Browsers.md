<!-- i18n source=812a95a7b513 -->

# Node とブラウザーでの画像の読み込み

SSIM.js はデコード済みの RGBA ピクセルを比較します。画像のデコードはアプリケーション側で行います。ここで示す例は画像をリサイズしません。Sharp は EXIF の向きを正規化し、Canvas はブラウザーがデコードした本来の寸法を使います。SSIM 自体の任意の比較用スケーリングは、画像の読み込みとは別の処理です。コアはデコード済みの RGBA を受け付けます。任意のブラウザー用エントリーポイントは、ランタイム依存関係なしで画像を読み込む便利な機能を追加します。

## ブラウザー用の便利な API

```js
import { compareImages, loadImage } from 'ssim.js/browser'

const result = await compareImages('/first.png', '/second.png')
console.log(result.mssim)

// Decode once for repeated calls, benchmarks or worker messages.
const pixels = await loadImage(fileInput.files[0])
```

`loadImage` は URL、File/Blob オブジェクト、HTMLImageElement を受け付け、本来の寸法を保ちます。デコードに失敗した場合も、一時的なオブジェクト URL を解放します。画像の読み込み、Canvas からのピクセル抽出、CORS ポリシーはブラウザー側の処理のままです。ベンチマークで計測する場合は、先に両方の画像を読み込み、コアの `ssim` API の呼び出しだけを計測してください。[プレイグラウンド](../demo/README.md)は、ワーカー内でこの手順に従っています。

## Node.js

デコーダーを別途インストールします。

```sh
npm install ssim.js sharp
```

`compare.mjs` として保存し、`node compare.mjs first.png second.png` を実行します。

```js
import sharp from 'sharp'
import { ssim } from 'ssim.js'

async function readPixels(file) {
  const { data, info } = await sharp(file)
    .rotate()
    .toColourspace('srgb')
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })
  return { width: info.width, height: info.height, data }
}

const files = process.argv.slice(2)
if (files.length !== 2)
  throw new Error('Usage: node compare.mjs before.png after.png')

const [before, after] = await Promise.all(files.map(readPixels))
console.log(ssim(before, after).mssim)
```

この例は、コアのアルゴリズムと同じく RGB チャンネルを比較し、アルファを無視します。描画時の透明度を含めて比較するには、両方の入力で `.ensureAlpha()` の前に `.flatten({ background: '#ffffff' })` を追加してください。必要なら寸法は明示的にそろえてください。リサイズは比較の結果を変えるので、選んだテスト方針の一部として扱ってください。

## ブラウザー

バンドラーを使う場合は `import { ssim } from 'ssim.js'` を使います。ブラウザーのネイティブモジュールとして使う場合は、ビルド済みの `dist/index.mjs` を `/vendor/ssim/index.mjs` で配信し、次のように URL を明示してインポートします。バンドラーもインポートマップもない状態で、ブラウザーから npm パッケージ名だけを指定してインポートしないでください。これらのファイルはアプリケーションと同じサイトから配信してください。

```js
// example: browser-module
import { ssim } from '/vendor/ssim/index.mjs'

async function readPixels(url) {
  const image = new Image()
  image.crossOrigin = 'anonymous'
  image.src = url
  await image.decode()
  const canvas = document.createElement('canvas')
  canvas.width = image.naturalWidth
  canvas.height = image.naturalHeight
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Canvas 2D is unavailable')
  context.drawImage(image, 0, 0)
  return context.getImageData(0, 0, canvas.width, canvas.height)
}

const [first, second] = await Promise.all([
  readPixels('/first.png'),
  readPixels('/second.png'),
])
console.log(ssim(first, second, { ssim: 'gaussian' }).mssim)
```

クロスオリジンの画像サーバーは CORS を許可している必要があります。許可がないと、Canvas からのピクセルの読み取りに失敗します。読み込みとデコードは非同期で、比較は同期的です。大きな画像では、UI の応答性を保つために比較をワーカーで実行してください。デコーダーやカラーマネジメントの違いによって、環境ごとにピクセルが変わることがあります。数値が厳密に一致するかを確かめるときは、デコード済みのフィクスチャを共有してください。

代わりに通常のスクリプトとして使う場合は、ビルド済みの `dist/ssim.web.js` をローカルで配信します。そのグローバル変数は、上の名前付きインポートではなく、関数を含むオブジェクトです。

```html
<script src="/vendor/ssim/ssim.web.js"></script>
<script>
  const compare = window.ssim.ssim
  // first and second must already be decoded RGBA objects.
  // compare(first, second, { ssim: 'gaussian' })
</script>
```

## ブラウザーのワーカー

同じバンドルを配信したうえで、次の内容を `/compare-worker.mjs` として保存します。

```js
// example: worker
import { ssim } from '/vendor/ssim/index.mjs'

self.onmessage = ({ data }) => {
  try {
    self.postMessage({ result: ssim(data.image1, data.image2, data.options) })
  } catch (error) {
    self.postMessage({ error: { name: error.name, message: error.message } })
  }
}
```

上の `readPixels` で `first` と `second` を読み込んだ後、比較を 1 回実行します。

```js
// example: worker-client
const worker = new Worker('/compare-worker.mjs', { type: 'module' })
try {
  const result = await new Promise((resolve, reject) => {
    worker.addEventListener(
      'message',
      ({ data }) => {
        if (data.error) reject(new Error(data.error.message))
        else resolve(data.result)
      },
      { once: true }
    )
    worker.addEventListener('error', reject, { once: true })
    worker.postMessage({
      image1: first,
      image2: second,
      options: { ssim: 'gaussian' },
    })
  })
  console.log(result.mssim)
} finally {
  worker.terminate()
}
```

この例では、呼び出し側のピクセルのバッファーを引き続き使えるよう、あえて転送リストなしの構造化複製を使っています。ArrayBuffer を転送すると、送信側からは切り離されます。この最適化は、アプリケーションがバッファーを所有していて手放せる場合にだけ追加してください。ワーカーの準備、複製、デコードには、ウォームアップ後のライブラリの比較時間とは別のコストがかかります。
