<!-- i18n source=83cf28d2e2a5 -->

# 更新日志

版本 5 让 SSIM.js 重新回到积极维护状态，目标有两个：准确复现作者的参考结果，并提供一个更快的替代方案，同时把取舍写清楚。

## 5.0.1 — 2026-12-05

**算法清理：** 移除三个旧算法。Gaussian 和 Weber 保留 5.0.0 中改进后的行为。

### 两个算法，各有明确用途

- **Gaussian** 仍是默认算法：需要忠于作者的 SSIM 参考实现时使用它。
- **Weber** 仍是更快的密集方框替代方案：使用 `{ ssim: 'weber' }`。
- 从公开的算法选项、TypeScript 类型、随包发布的内核和演练场中**移除了 `fast`、`original` 和 `bezkrovny`**。这些历史实现被意外带进了 5.0.0。本版本在 5.x 系列内纠正了这一点。

现在传入已移除的算法会抛出 `TypeError`。请选择 Gaussian 或 Weber，并重新校准所有阈值：这两种算法不能互换。独立的预处理选项 `downsample: 'fast'`、`downsample: 'original'` 和 `rgb2grayVersion: 'original'` 仍然支持。

### 体积更小，保留的算法不变

- Gaussian 和 Weber 保持 5.0.0 的分数和相似度图。与已发布的 5.0.0 包做的精确比对覆盖 108 种组合，涵盖算法、窗口大小、灰度模式、降采样和相似度图输出。
- 移除未使用的内核后，完整核心 ESM 从 **4.91 KiB 降到 3.92 KiB（gzip）**。两个公开入口仍然没有运行时依赖。
- 历史实现作为仅用于开发的研究样例固定保留，因此无需随包发布这些算法也能复现以前的测量。

### 文档与演练场

- 恢复了 README 中的对比图像，并缩短了入门步骤。
- 在 GitHub Pages 上把交互式演练场放在最前面，并提供面向开发者的指南、一篇入门介绍，以及更深入的研究与验证依据。
- 把 wiki 中有用的内容迁移到网站；旧的 wiki 页面指向对应的新页面。新增本更新日志，把各版本的变更集中在一处。

### 迁移

**从 5.0.0 升级：** 如果使用默认的 Gaussian 或显式选择 Weber，这次修正不需要修改代码或阈值。它们的分数和相似度图不变。

如果选择了 `fast`、`original` 或 `bezkrovny`，请显式选择一个受支持的算法：

```js
// Before: a removed algorithm
ssim(before, after, { ssim: 'fast' })

// After: author-reference fidelity
ssim(before, after, { ssim: 'gaussian' })

// Or: the faster dense-box alternative
ssim(before, after, { ssim: 'weber' })
```

已移除的名称现在会抛出 `TypeError`；它们不是别名。切换算法后，用有代表性的图像重新运行对比并重新校准阈值。如果要使用相似度图，保留 `map: true`。

预处理选项 `downsample: 'fast'`、`downsample: 'original'` 和 `rgb2grayVersion: 'original'` 仍然支持。不要重命名这些选项。

### 更多信息

参见[迁移指南](docs/Migration.md)和[算法指南](docs/Algorithms.md)。

## 5.0.0 — 2026-12-05

**算法改进与现代化。** 这个版本仍然支持全部五个算法名称；三个旧选项在 5.0.1 中才被移除。早期规划把这项工作称为 v4，但 npm 上已经有 4.0.0 和 4.0.1，两者都发布于 2019 年 12 月 27 日，所以这项工作以 v5 发布。3.5.0 包发布得更晚，在 2020 年 10 月 12 日；仅凭版本号看不出这段历史的发布顺序。旧的 4.x 包默认使用 `fast`，也没有 Weber 算法。它们与交接文档中最初标为 “v4” 的现代化工作无关。

### 参考保真度与数值改进

- 将**作者参考 Gaussian 配置设为默认**，取代 Weber 作为默认选项。修正了历史上偶数尺寸方框降采样的起点，并为参考流水线加入与 MATLAB 兼容的灰度系数。
- 优化 Gaussian 滤波：奇数窗口使用对称的可分离滤波，偶数窗口使用直接卷积核，并保持所请求的窗口大小。
- 改进 Weber：使用宽位滚动矩缓冲区和补偿式的逐行池化。Float64 求和修复了大窗口下的有符号 32 位溢出，同时保留它原有的矩量化方式。例如，使用 182×182 窗口对常数图像做对比，现在返回约 **0.801893**，而不是 **−0.000362**。
- 用 **1,167 个已发表的 LIVE/IVC 分数**验证了参考配置，平均分数最大误差为 **8.17e-14**，并复现了作者报告的与主观评分之间的秩相关。这些是特定数据集上的验证结果，不保证每张图像或每种应用都与人的判断一致。

### API 与平台变更

- **默认只返回分数**；需要相似度图时传入 `{ map: true }`。只需要平均分数时，这样可以避免分配完整的相似度图。
- 提供 ESM、CommonJS、TypeScript 声明和用于浏览器的全局变量构建。浏览器图像加载辅助函数位于独立的 `ssim.js/browser` 入口。
- 要求 **Node 22.14+** 或现代浏览器。不再支持 AMD 加载、针对旧浏览器的转换和私有的内部辅助函数。
- 在计算之前验证图像尺寸、RGBA 字节缓冲区和选项；格式错误的输入和不支持的值会产生明确的错误。
- 用现代的构建方式、Node 原生测试、浏览器检查以及可复现的兼容性与参考验证，取代了过时的构建和测试工具。通过 GitHub Actions 恢复了带 npm 来源证明（provenance）的发布流程。

**从 3.x 升级：** 默认分数可能改变。显式选择 Weber 可以使用之前的默认流水线；如果要使用 `ssim_map`，加上 `map: true`。比较新旧结果时，仍需留意大窗口溢出的修复和浮点舍入。阅读[迁移指南](docs/Migration.md)。

最初的 5.0.0 包仍然暴露五个算法名称。它们的移除属于上面的 **5.0.1**，不是已发布的 5.0.0 API 的一部分。

[已发布的 5.0.0 版本](https://github.com/obartra/ssim/releases/tag/v5.0.0)

### 迁移

**从 3.5.0 / 3.x 升级：** 5.0.0 改进了算法并让 API 现代化。它**没有**移除 `fast`、`original` 或 `bezkrovny`；这些移除属于 5.0.1。采用 5.0.0 的改进时，请检查以下变更。**从历史版本 4.0.0 / 4.0.1 升级：** 平台、相似度图和输入方面的变更同样适用，但算法请按下面的专门说明处理；那些包的默认值不同。

| 如果你的应用…                          | 需要做的修改                                                                                |
| -------------------------------------- | ------------------------------------------------------------------------------------------- |
| 使用 3.x 的默认算法                    | 需要作者参考保真度时选择 Gaussian 并重新校准阈值，或显式选择 Weber 以使用之前的默认流水线。 |
| 读取 `result.ssim_map`                 | 传入 `{ map: true }`；默认现在只返回分数和计时。                                            |
| 选择 `fast`、`original` 或 `bezkrovny` | 安装当前 v5 版本时，按上面 5.0.1 的说明操作。                                               |
| 运行在较旧的平台上                     | 升级到 Node 22.14+ 或现代浏览器。ES2022 输出不支持 IE 或 AMD 加载器。                       |
| 导入私有辅助函数                       | 从 `ssim.js` 或 `ssim.js/browser` 导入；不支持私有的 `src/*` 和不带扩展名的深层导入。       |

#### 从历史版本 4.0.0 或 4.0.1 升级

这两个 2019 年的包都默认使用 `fast`，并且只支持 `fast`、`original` 和 `bezkrovny`。这三个选项在 5.0.0 中保留，在 5.0.1 中移除。请选择 Gaussian（参考保真度）或 Weber（密集方框，速度优先），并重新校准阈值。Weber 不是用来兼容旧 4.x 默认值的设置。

```js
// After upgrading an old 4.x consumer that needs a local map:
const result = ssim(before, after, { ssim: 'gaussian', map: true })
```

这样保留的是分数和相似度图的结果字段，而不是旧算法的数值。编写这份指引时检查了已发布的 4.0.0 和 4.0.1 的入口和默认值；不对这些版本做广泛的数值一致性保证。

#### 保留 3.x 的默认流水线和相似度图

```js
import { ssim } from 'ssim.js'

// Before: 3.x selected Weber and returned a map by default.
const previous = ssim(before, after)

// After: choose both explicitly in v5.
const result = ssim(before, after, { ssim: 'weber', map: true })
console.log(result.mssim, result.ssim_map.data)
```

如果只需要平均分数，省略 `map: true`。要采用与研究结果一致的 Gaussian 配置，使用 `ssim(before, after)`，并在自己的图像上重新校准阈值。Gaussian 和 Weber 的分数不能互换。

#### 检查输入和导入

以 `Uint8Array`、`Uint8ClampedArray` 或 Node `Buffer` 传入解码后的 RGBA 数据，尺寸为正整数，字节数正好是 `width * height * 4`。普通数组、被当作像素缓冲区的编码文件、未知选项和无效数值都会被拒绝。两张图像的尺寸必须一致，降采样后的宽和高都必须至少为 `windowSize`（默认为 11）。

ESM 和 CommonJS 导入仍然支持：

```js
import { ssim } from 'ssim.js' // ESM
// const { ssim } = require('ssim.js') // CommonJS
```

使用普通 script 标签时，`dist/ssim.web.js` 会以全局变量的形式提供 `ssim.ssim(...)`；用这个脚本或 ESM 导入替换 AMD 加载。浏览器图像加载辅助函数单独从 `ssim.js/browser` 提供。

#### 重新检查数值假设

显式选择 Weber 会保留之前的默认流水线，但不保证与每个 3.x 结果逐位一致。宽位求和修复了大窗口溢出（例如，182×182 常数图像对比的结果从约 −0.000362 变为 0.801893），优化后的池化也可能改变最后一位的舍入。新的 Gaussian 默认实现还修正了参考预处理，可能显著改变分数。请重新验证阈值，不要假定旧值仍然适用。

开发本仓库时，使用 `npm ci` 代替 Yarn Classic，并使用当前的构建和测试脚本。发布的包对使用方仍然没有运行时依赖。
