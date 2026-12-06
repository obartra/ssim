<!-- i18n source=968d0030c785 -->

# 用法

```js
import { ssim } from 'ssim.js'
const { mssim, performance } = ssim(image1, image2, options)
// Request local scores when needed:
const { ssim_map } = ssim(image1, image2, { ...options, map: true })
```

`image1` 和 `image2` 是已解码的 RGBA 对象，`width` 和 `height` 为相同的正整数，并有一个名为 `data` 的 `Uint8ClampedArray` 或 `Uint8Array`（包括 Node `Buffer`），其中包含 `width * height * 4` 个值。可以使用浏览器的 `ImageData`，也可以用解码器的输出构造相同结构的对象。路径、URL 或编码后的图像缓冲区都不是图像数据对象。请先解码；加载不属于同步比较 API 的范围。

Alpha 通道不参与灰度转换。对透明度敏感的比较，请先把两张图像合成到同一背景上。请对齐图像，并在解码器中使用相同的方向和颜色处理。SSIM 不会配准图像、检测物体或补偿位移。

## 选择算法

默认算法是采用作者参考设置的 Gaussian：`ssim: 'gaussian'`、`rgb2grayVersion: 'matlab'` 和 `downsample: 'wang'`。`{ ssim: 'weber' }` 选择 Weber，它有自己的默认值：`rgb2grayVersion: 'integer'` 和 `downsample: 'original'`。每种选择的代价见[算法](Algorithms.md)，另见[参考保真度](Reference-fidelity.md)。

默认只返回平均分数。`map: true` 会额外返回相似度图；省略它不会改变分数的计算方式或精度。

## 选项

| 选项              | 默认值       | 可接受的值 / 行为                                          |
| ----------------- | ------------ | ---------------------------------------------------------- |
| `map`             | `false`      | 布尔值；仅为 true 时分配并返回相似度图                     |
| `ssim`            | `'gaussian'` | `'gaussian'`、`'weber'`                                    |
| `windowSize`      | `11`         | 局部窗口尺寸；使用正整数                                   |
| `k1`              | `0.01`       | 非负的第一个稳定常数                                       |
| `k2`              | `0.03`       | 非负的第二个稳定常数                                       |
| `bitDepth`        | `8`          | 用于动态范围常数的通道位深                                 |
| `downsample`      | `'wang'`     | `'wang'`、`'original'` 或 `false`；`'fast'` 等同于 `false` |
| `maxSize`         | `256`        | `wang` / `original` 降采样使用的尺度参数                   |
| `rgb2grayVersion` | `'matlab'`   | `'integer'`、`'original'` 或 `'matlab'`                    |

表中的默认值是 Gaussian 的。Gaussian 与作者的参考实现一致；Weber 使用密集方框窗口，耗时更少。两者的分数不能互换。其他任何 `ssim` 值都会抛出 `TypeError`。

original 降采样会先做低通滤波，再按由图像尺寸和 `maxSize` 推算出的整数步长采样；它不保证严格的输出尺寸上限。`false` 会跳过这一步，`'fast'` 也一样。这个包在加载图像时从不缩放图像。

`bitDepth` 影响稳定常数，不影响图像解码或数据存储。修改它不会把 8 位输入转换成更高精度的数据。稳定常数为零时，Weber 可能出现未定义的除法。`gaussian` 配置保留作者针对退化图像块的分段规则。除非要复现某个特定的参考配置，否则请使用默认值。

## 降采样与相似度图尺寸

对于 `original` 和 `wang`，步长为 `max(1, round(min(width,height) / (maxSize ?? 256)))`。保留的尺寸为 `ceil(width / stride)` 乘 `ceil(height / stride)`。`maxSize` 并不限制较长的一边。之后，k×k 密集窗口的相似度图宽高等于保留的宽高减去 k 再加一。两种算法都保留请求的窗口尺寸。

两种自动模式的区别在于偶数步长时平均窗口的起点。`wang` 遵循作者的 MATLAB 代码；`original` 是 Weber 的默认值。两者都先把 RGB 转换为取整后的字节亮度，再求平均。只有 Weber 之后会把平均后的采样值取整。`false` 和 `'fast'` 不缩放像素；如需缩放，请在比较之前自行完成。

## 结果

| 字段          | 含义                                                                         |
| ------------- | ---------------------------------------------------------------------------- |
| `mssim`       | 平均结构相似性分数；不是另一种多尺度指标 MS-SSIM                             |
| `ssim_map`    | `{ width, height, data }`，局部分数按行优先顺序排列，仅在 `map: true` 时提供 |
| `performance` | 比较耗时，单位为毫秒，不包含解码                                             |

相似度图的尺寸取决于降采样和实现方式。不要假设它与输入尺寸相同。分数为 `1` 表示在该配置下相似度最高，并不能证明 RGBA 完全相等。分数可能为负；分数不是百分比。不存在判断质量是否可接受的通用阈值。

如果降采样后图像的任一有效维度小于 `windowSize`，两种算法都会抛出 `RangeError`。

## 验证

SSIM.js 会拒绝格式错误的图像对象、非字节存储、尺寸不一致的输入，以及长度不恰好等于 `width * height * 4` 的缓冲区。两个维度和 RGBA 字节数都必须是正的安全整数。来自其他 realm 的字节视图和指向更大底层缓冲区的视图都可以接受；像素数量由视图长度决定。验证不会复制输入像素。

未知的选项名和无效的枚举值会抛出 `TypeError`。数值选项必须是有限数：`k1` 和 `k2` 非负，且平方后的稳定常数不能溢出；`windowSize` 和 `maxSize` 是正的安全整数；`bitDepth` 是 1 到 32 之间的整数。显式传入 `maxSize: undefined` 会保留默认的降采样回退值。其他数值选项传入 undefined 视为无效，不会悄悄覆盖默认值并让 NaN 扩散。

对象、数据或枚举类型格式错误会产生 `TypeError`；无效的尺寸、长度、数值选项以及过大的窗口会产生 `RangeError`。错误信息会指明相关的输入或选项。输入数组和选项对象永远不会被修改。稳定常数为零的设置仍然可用，以便用于参考实现或 UQI。退化的 Weber 比较可能得到未定义的结果；Gaussian 使用作者的分段规则。

要复现某个结果，请记录包版本、解码后的像素、尺寸、算法、灰度转换、窗口、稳定常数、位深以及缩放/降采样设置。计时时，请在目标设备上测量多次预热后的比较；`performance` 字段不是可移植的基准测试。

两种算法都使用请求的窗口尺寸，包括偶数尺寸。

大窗口的 Weber 比较使用宽位求和缓冲区，因此求和结果不会溢出 32 位整数。见[性能说明](Performance.md)。

## 作者参考配置

使用 `{ ssim: 'gaussian' }` 复现作者的 Gaussian SSIM 配置。除非显式覆盖，它会选择 `rgb2grayVersion: 'matlab'` 和 `downsample: 'wang'`。Weber 保留自己的预处理默认值。显式指定的偶数 Gaussian 窗口保留请求的尺寸。完整的已发表分数和数值约定见[参考保真度](Reference-fidelity.md)。
