<!-- i18n source=eac0d124d350 LIBRARY_SPEED=b8d36ff53610 -->

# 与其他 SSIM 库的速度对比

SSIM.js 与其他广泛使用的 JavaScript SSIM 库一起计时，也与自己的早期版本对比。每个库拿到相同的解码像素，返回 11×11 窗口上的平均 SSIM 分数。[首页](https://obartra.github.io/ssim/#speed-section) 绘制了这些数据，并会在你的浏览器中重新运行一遍。

## 结果

<!-- LIBRARY_SPEED:START -->

| 库                                   | 类型          | 1920×1080 截图 | 1024×768 照片 | 256×256 缩略图 |
| ------------------------------------ | ------------- | -------------: | ------------: | -------------: |
| SSIM.js Weber                        | 方框 SSIM     |           18.2 |          5.97 |           1.03 |
| SSIM.js Gaussian                     | Gaussian SSIM |           26.4 |          17.7 |           4.58 |
| @blazediff/ssim Hitchhiker’s，平均值 | 分块 SSIM     |           67.5 |          22.0 |           1.77 |
| image-ssim                           | 分块 SSIM     |           92.9 |          13.9 |          0.938 |
| @blazediff/ssim Gaussian             | Gaussian SSIM |            135 |          48.6 |           10.7 |
| ssim.js 4.0.1                        | 早期 SSIM.js  |            515 |           107 |           21.9 |
| ssim.js 3.5.0                        | 早期 SSIM.js  |            540 |           105 |           13.8 |

单次比较耗时的中位数，单位为毫秒，按第一组图像对从快到慢排列。记录于 2026-12-05，Node 22.23.5，Intel Xeon Processor @ 2.30GHz。版本：ssim.js 5.0.1，@blazediff/ssim 2.0.0，image-ssim 0.2.0，ssim.js 早期版本 3.5.0 和 4.0.1。

<!-- LIBRARY_SPEED:END -->

[原始报告](benchmarks/library-speed.json) 包含每个库在每组图像对上的分数、输入哈希和样本数。

## 包含哪些库

npm 记录到某个库一周下载量达到 1,000 次，它就会被纳入。2026 年 11 月 28 日至 12 月 4 日这一周的数据：

| 包              |  周下载量 | 是否纳入                |
| --------------- | --------: | ----------------------- |
| image-ssim      | 7,728,846 | 是                      |
| ssim.js         | 1,480,112 | 是，另含 3.5.0 和 4.0.1 |
| @blazediff/ssim |    51,553 | 是，两种模式都包含      |
| @4bitlabs/ssim  |        15 | 否                      |
| ssim-ts         |        11 | 否                      |
| ssim-grey       |         6 | 否                      |

有两类工具无论使用量多少都不纳入：

- 像素差异工具，例如 pixelmatch。它们统计变化的像素，做的是另一件事，所以它们的耗时与 SSIM 无关。[应用研究](Applications.md) 比较了每类工具能检出什么。
- 原生绑定和 WebAssembly 构建。它们是编译后的代码，有各自的安装方式和平台限制。本页只比较 JavaScript 与 JavaScript。

## 如何解读

这些库计算三类 SSIM。

| 类型          | 窗口                                       | 对应行                                     |
| ------------- | ------------------------------------------ | ------------------------------------------ |
| Gaussian SSIM | 加权的 11×11，即作者发表的配置             | SSIM.js Gaussian、@blazediff/ssim Gaussian |
| 方框 SSIM     | 均匀权重，覆盖每个位置                     | SSIM.js Weber                              |
| 分块 SSIM     | 均匀权重，互不重叠，因此每张图的窗口少得多 | image-ssim、@blazediff/ssim Hitchhiker’s   |

- 每一行都是 11×11 窗口上的平均 SSIM。其他选项保持各库的默认值。SSIM.js 的两种算法和 @blazediff/ssim Gaussian 都会按 SSIM 作者的建议，先缩小大图再计算分数。分块类的库按分块在全分辨率上计算。
- @blazediff/ssim 的 Hitchhiker's 模式默认按变异程度池化：它返回局部分数的 `1 - stddev/mean`，这是另一种统计量。这里用它自己提供的普通平均选项 `covPooling: false` 运行，以便同等比较。在作者的图像上，它的默认池化比平均值更贴近人类评分：LIVE 上 0.931 对 0.928，IVC 上 0.844 对 0.808。[准确度报告](benchmarks/library-accuracy.json) 记录了两种设置。
- 耗时更短不代表两个分数可以互换。窗口不同，得出的数值也不同。[选择算法](Algorithms.md) 给出了 Gaussian 与 Weber 之间的实测取舍。
- ssim.js 3.5.0 计算的就是现在的 Weber，分数相同。ssim.js 4.0.1 计算的是较早的 Gaussian，分数与现在的略有不同。

## 准确度

同样的库、同样的设置，也对 SSIM 作者发表过结果的 1,167 对图像计算了分数。`npm run benchmark:accuracy` 记录每个库与已发表分数的偏差，以及它在 LIVE 和 IVC 上与人类评分的吻合程度。[首页](https://obartra.github.io/ssim/#accuracy) 绘制了这张表，[原始报告](benchmarks/library-accuracy.json) 保存了全部数据。[参考保真度](Reference-fidelity.md) 解释了 SSIM.js Gaussian 为什么能吻合。

## 方法

- 输入：已在内存中的解码 RGBA 像素，每个库完全相同。导入、图像解码和进程启动都不计入计时。
- 3 组图像对，由算术方式生成，因此 Node 和每个浏览器计时的是同样的像素：一张改动了一个控件的 1920×1080 截图，一张每个像素都有改动的 1024×768 类照片图像，以及一张每个像素都有改动的 256×256 缩略图。
- 每一轮中每个库都在新进程里运行，各轮之间轮换顺序。调用先预热，再以约 8 ms 为一批采样。结果取全部样本的中位数。
- 一台机器和 3 组图像对不能代表所有设备或工作负载。请在你自己的机器上运行。

## 复现

```sh
npm ci
npm run build
npm ci --prefix benchmarks/libraries
npm run benchmark:libraries
```

这些库锁定在 `benchmarks/libraries` 中，永远不会随 npm 包发布。图像对在 `demo/speed-fixtures.mjs` 中，适配器在 `demo/speed-adapters.mjs` 中。网站和本报告共用这两个文件。
