<!-- i18n source=812a95a7b513 -->

# 在 Node 和浏览器中加载图像

SSIM.js 比较的是已解码的 RGBA 像素。图像解码由你的应用负责。这些示例不会缩放图像。Sharp 会统一 EXIF 方向；Canvas 使用浏览器解码得到的原始尺寸。SSIM 自身可选的比较缩放与图像加载无关。核心库接受已解码的 RGBA；可选的浏览器入口在不引入任何运行时依赖的前提下提供了便捷的加载功能。

## 浏览器便捷 API

```js
import { compareImages, loadImage } from 'ssim.js/browser'

const result = await compareImages('/first.png', '/second.png')
console.log(result.mssim)

// Decode once for repeated calls, benchmarks or worker messages.
const pixels = await loadImage(fileInput.files[0])
```

`loadImage` 接受 URL、File/Blob 对象和 HTMLImageElement，保留原始尺寸，并且即使解码失败也会释放临时的对象 URL。图像加载、Canvas 像素提取和 CORS 策略仍然是浏览器的操作。做基准测试时，请先加载两张图像，然后只对核心 `ssim` API 的调用计时。[演练场](../demo/README.md)在 worker 中遵循这一做法。

## Node.js

另外安装一个解码器：

```sh
npm install ssim.js sharp
```

保存为 `compare.mjs`，然后运行 `node compare.mjs first.png second.png`：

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

这个示例比较 RGB 通道并忽略 Alpha，与核心算法的做法一致。如果要比较渲染后的透明效果，请对两个输入都在 `.ensureAlpha()` 之前加上 `.flatten({ background: '#ffffff' })`。如有需要，请显式统一尺寸；缩放会改变比较结果，应当作为你所选测试策略的一部分。

## 浏览器

使用打包工具时，写 `import { ssim } from 'ssim.js'`。如果要使用原生浏览器模块，请把构建产物 `dist/index.mjs` 部署到 `/vendor/ssim/index.mjs`，然后使用下面显式的 URL 导入。在没有打包工具或 import map 的情况下，不要在浏览器中按裸 npm 包名导入。这些文件请与你的应用部署在同一站点下。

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

跨源图像服务器必须允许 CORS，否则从 canvas 读取像素会失败。加载和解码是异步的；比较是同步的。对于大图像，请在 worker 中运行比较，以保持界面响应。解码器和色彩管理的差异可能让不同环境下的像素不同，因此在检查数值是否完全一致时，请共用解码后的测试数据。

如果改用普通脚本，请在本地部署构建产物 `dist/ssim.web.js`。它的全局变量是一个包含该函数的对象，而不是上面的具名导入：

```html
<script src="/vendor/ssim/ssim.web.js"></script>
<script>
  const compare = window.ssim.ssim
  // first and second must already be decoded RGBA objects.
  // compare(first, second, { ssim: 'gaussian' })
</script>
```

## 浏览器 worker

把下面的代码保存为 `/compare-worker.mjs`，并使用同一个部署好的 bundle：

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

用上面的 `readPixels` 加载 `first` 和 `second` 之后，运行一次比较：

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

这个示例有意使用不带转移列表的结构化克隆，因此调用方的像素缓冲区仍然可用。转移 ArrayBuffer 会让它与发送方分离；只有当你的应用拥有这些缓冲区并且可以放弃它们时，才加上这项优化。worker 的创建、克隆和解码都有开销，这些开销不计入库的预热比较耗时。
