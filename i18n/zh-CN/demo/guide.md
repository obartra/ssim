<!-- i18n source=29c8286bd5a8 -->

# 从两张图像开始。

SSIM.js 比较已对齐图像的结构。可以用它衡量压缩质量、检查图像处理带来的变化，或排查截图之间的差异。

<div class="callout">第一次接触 SSIM？<a href="./#explorer">先看可视化介绍</a>，再到<a href="./playground.html">演练场</a>里试试示例或你自己的图像。你的图像始终留在浏览器中。</div>

**已经在用 SSIM.js？** 先看[升级指南](docs/Migration.md)，里面有修改前后的示例和各版本的具体步骤。

## 安装

```sh
npm install ssim.js
```

需要 Node 22.14+ 或常青浏览器：Chrome、Edge、Firefox 和 Safari 的当前及上一个稳定版本。构建目标为 ES2022，旧版浏览器未经测试。没有运行时依赖。包内包含 ESM、CommonJS 和 TypeScript 类型声明。

## 在浏览器中

使用打包工具时，可以直接比较图像 URL 或文件：

```js
import { compareImages } from 'ssim.js/browser'

const result = await compareImages('/before.png', '/after.png')
console.log(result.mssim)
```

`compareImages` 接受 URL、`File`/`Blob` 对象和 `HTMLImageElement`。两张图像的尺寸必须一致。跨源 URL 需要 CORS 许可。

<details>
<summary>不使用打包工具</summary>

把包中的 `dist` 目录和你的网站一起部署：

```html
<script type="module">
  import { compareImages } from './dist/browser.mjs'
  const { mssim } = await compareImages('./before.png', './after.png')
  document.querySelector('#score').textContent = mssim
</script>
<p id="score"></p>
```

请通过 HTTP 服务器访问，不要以本地文件的方式打开 HTML。

</details>

## 在 Node.js 中

核心库处理的是像素。要打开文件，请另外安装解码器，例如 `sharp`：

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

保存为 `compare.mjs`，然后运行 `node compare.mjs`。这段代码会统一图像方向，但不会缩放、裁剪或对齐图像。

<details>
<summary>已经有像素数据？直接使用核心库。</summary>

```js
import { ssim } from 'ssim.js'

const image = {
  width: 16,
  height: 16,
  data: new Uint8ClampedArray(16 * 16 * 4).fill(255),
}
console.log(ssim(image, image).mssim) // 1
```

传入 `{ width, height, data }`，且字节数恰好为 `width * height * 4`。支持 `Uint8Array`、`Uint8ClampedArray`、Node `Buffer` 和浏览器 `ImageData`。Alpha 通道会被忽略：如果透明度会影响结果，请先把两张图像合成到同一背景上。

CommonJS：`const { ssim } = require('ssim.js')`。

</details>

## 读懂结果

| 字段          | 得到什么                                                           |
| ------------- | ------------------------------------------------------------------ |
| `mssim`       | 平均结构相似性。越高越相似；完全相同的输入得分为 1。可能出现负值。 |
| `performance` | 比较耗时，单位为毫秒，包含预处理，不包含图像解码。                 |
| `ssim_map`    | 相似度图：各处的局部分数，仅在请求 `{ map: true }` 时返回。        |

分数**不是百分比**，也不是通用的通过/失败阈值。请用你自己应用中的样例校准阈值。较高的平均值可能掩盖一处细小的修改；如果这类修改很重要，请使用相似度图或像素差异。

## 找出局部差异

```js
const { mssim, ssim_map } = ssim(before, after, { map: true })
// ssim_map: { width, height, data } — scores in row-major order
```

默认情况下，比较之前会先运行作者的自动尺度选择。如需全分辨率的局部窗口，请使用 `{ map: true, downsample: false }`。窗口必须能放进图像内部。只有完整的窗口才会计分，因此相似度图的尺寸与输入尺寸不同。

<details>
<summary>该选哪种算法？</summary>

Gaussian 是默认算法，给出与作者一致的数值：它复现作者发表的 1,167 个分数，误差在 8.17 × 10<sup>−14</sup> 以内。当分数需要与已发表的结果、其他工具或论文中的阈值一致时，选择它。

Weber 用这种一致性换取时间。在相同的图像对上，它的耗时是 Gaussian 的 35%。它的分数与已发表分数平均相差 0.024，最多相差 0.154，因此阈值不能直接沿用。在 LIVE 数据集上，它对图像质量的排序与 Gaussian 相当（Spearman 0.947 对 0.948）；在 IVC 上则不如 Gaussian（0.849 对 0.902）。

| 算法       | 适用场景                     | 选择方式                        |
| ---------- | ---------------------------- | ------------------------------- |
| `gaussian` | 分数需要与已发表的结果一致   | `ssim(a, b)`                    |
| `weber`    | 每次比较的耗时比一致性更重要 | `ssim(a, b, { ssim: 'weber' })` |

完整数据及其测量方式见[算法](docs/Algorithms.md)。`mssim` 指平均 SSIM，不是另一种名为 MS-SSIM 的算法。

</details>

## 进一步了解

- [API 和全部选项](docs/Usage.md)
- [浏览器 worker、图像加载和 TypeScript](docs/Node-and-Browsers.md)
- [升级指南](docs/Migration.md)
- [实际应用和失效场景](docs/Applications.md)
- [常见问题](docs/FAQ.md)
- [研究：如何验证结果](research.md)

每个 v5 版本的变化见[更新日志](CHANGELOG.md)。
