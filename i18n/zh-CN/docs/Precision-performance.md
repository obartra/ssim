<!-- i18n source=1d50923b9340 -->

# 精度与性能探索

记录于 2026-11-29T21:27:51.870Z。这是一项已冻结的研究，基线为提交 `804eb56`（bundle `ed1d0fa3`）的完整相似度图版本。完整研究保存在本地分支 `research/precision-study`。之后的一项改动让公开 API 中的相似度图改为按需返回；这里的计时仍只适用于所记录的完整相似度图基线。

在这台主机上，输出普通数值相似度图且结果精确的配置中，实测最快的是 **wasm-indexed64**（在七个测试样例上为 1.00–2.28×）。这个排名使用各样例加速比的几何平均数，不是通用的性能保证。拥有所有权的类型化相似度图、仅分数输出和固定参考图像属于不同的约定，分别列在下文。所有精确变体都保持当前与作者已发表值一致的精度；文中展示的精确结果提速不需要任何近似。

## 测试了什么

在七个现有的对比测试样例上测试 25 种配置，每种配置使用 3 个相互隔离的 Node 进程，并轮换进程顺序。每个进程对每个样例执行 8 次预热和 12 个批量样本；中位数合并全部 36 个样本。输入哈希、原始样本、初始化与首次调用时间以及源码指纹都保存在[计时数据](../benchmarks/precision/results/timing.json)中。计时包括固定配置下的输入与选项检查、预处理、滤波、池化和拥有所有权的输出，不包括模块导入、输入解码和文件读取。缓存参考图像和常驻输入这两类行按 API 的明确设计，每次调用做的工作更少；它们不能直接替换一次性对比来比较。

准确性检验使用作者发表的全部 1167 条 LIVE/IVC 记录，另加 20 对合成的平坦、近平坦、脉冲和对比度反转图像，以及 7 对基准测试图像（包括 3 倍缩放），检查完整的相似度图和输入是否被修改。冻结的当前 JavaScript 默认实现是相似度图的判定基准；独立发表的数值是平均分数的判定基准。另外单独检查了全部 16,777,216 种字节 RGB 组合，确认 LUT 与舍入结果完全一致。参见[准确性数据](../benchmarks/precision/results/accuracy.json)和记录的构建参数。

这些原型只实现固定默认值：11 像素 Gaussian、sigma 1.5、默认常数、MATLAB 灰度和 Wang 缩放。它们没有实现完整的公开选项与错误约定。任何公开集成都需要处理回退和自定义选项，并做进一步的兼容性检查。

## 影响与精度

速度大于 1× 表示更快。下表中的上界是在所评估数据上观察到的最大值，不是通用的误差保证。

| 实验                  | 相对研究中完整相似度图基线的预热后速度 | 最大平均分数偏差 | 最大相似度图偏差 | 输出 / 工作量                       |
| --------------------- | -------------------------------------: | ---------------: | ---------------: | ----------------------------------- |
| baseline              |                             1.00–1.00× |                0 |                0 | 新建数值相似度图                    |
| fused-prepare         |                             0.79–1.03× |                0 |                0 | 新建数值相似度图                    |
| unrolled11            |                             0.88–1.10× |                0 |                0 | 新建数值相似度图                    |
| combined              |                             0.83–1.15× |                0 |                0 | 新建数值相似度图                    |
| workspace             |                             0.85–1.17× |                0 |                0 | 新建数值相似度图                    |
| score-only            |                             0.88–1.15× |                0 |                — | 仅分数                              |
| typed-map             |                             0.89–1.18× |                0 |                0 | 新建 Float64 相似度图               |
| mixed-rows            |                             0.88–1.10× |          1.02e-5 |          9.43e-5 | 新建数值相似度图                    |
| mixed-inputs          |                             0.88–1.16× |         4.30e-10 |          1.06e-7 | 新建数值相似度图                    |
| mixed-both            |                             0.88–1.14× |          1.02e-5 |          9.43e-5 | 新建数值相似度图                    |
| truncated9            |                             0.92–1.39× |          2.47e-2 |          3.54e-1 | 新建数值相似度图                    |
| cached-reference      |                             1.51–2.15× |                0 |                0 | 固定参考图像，新建相似度图          |
| cached-score          |                             1.58–2.37× |                0 |                — | 固定参考图像，仅分数                |
| wasm-scalar64         |                             0.85–1.24× |                0 |                0 | 新建数值相似度图                    |
| wasm-simd64           |                             0.90–1.52× |                0 |                0 | 新建数值相似度图                    |
| wasm-indexed64        |                             1.00–2.28× |                0 |                0 | 新建数值相似度图                    |
| wasm-score64          |                             1.06–2.58× |                0 |                — | 仅分数                              |
| wasm-typed64          |                             1.03–2.37× |                0 |                0 | 新建 Float64 相似度图               |
| wasm-resident64       |                             0.97–1.55× |                0 |                0 | 常驻 WASM 输入，新建相似度图        |
| wasm-simd32           |                             0.92–1.68× |          1.97e-5 |          5.43e-4 | 新建数值相似度图                    |
| wasm-score32          |                             1.10–3.51× |          1.97e-5 |                — | 仅分数                              |
| wasm-cached64         |                             1.67–2.28× |                0 |                0 | 固定参考图像，新建数值相似度图      |
| wasm-cached-indexed64 |                             1.95–3.59× |                0 |                0 | 固定参考图像，新建数值相似度图      |
| wasm-cached-typed64   |                             1.99–3.58× |                0 |                0 | 固定参考图像，新建 Float64 相似度图 |
| wasm-cached-score64   |                             1.99–4.11× |                0 |                — | 固定参考图像，仅分数                |

所有精确配置（baseline、fused-prepare、unrolled11、combined、workspace、score-only、typed-map、cached-reference、cached-score、wasm-scalar64、wasm-simd64、wasm-indexed64、wasm-score64、wasm-typed64、wasm-resident64、wasm-cached64、wasm-cached-indexed64、wasm-cached-typed64、wasm-cached-score64）在所评估的图像对上，平均分数和所有可得的相似度图数值都逐位相同。它们相对作者已发表值的最大误差是 8.17e-14，继承自当前实现。仅分数的行不返回相似度图，因此无法证明相似度图一致。

这些数据区分了几种数值上的选择：mixed-inputs 以 Float32 存储降采样后的小数样本；mixed-rows 对水平方向的矩行做舍入；mixed-both 两者都做。SIMD32 对预处理后的样本、权重、矩和局部运算使用 Float32，平均值累加使用 Float64。Truncated9 把权重重新归一化为九个抽头，同时保留原来 11 窗口的中心位置和输出几何，因此它的差异来自支撑范围的变化，而不是多出来的输出位置。

## 预热后的绝对计时

| 实验                  | 256×256 噪声 | 1024×768 界面 | 1080p 界面 |
| --------------------- | -----------: | ------------: | ---------: |
| baseline              |      4.57 ms |      12.33 ms |   25.61 ms |
| fused-prepare         |      4.44 ms |      14.10 ms |   29.16 ms |
| unrolled11            |      4.57 ms |      13.03 ms |   25.77 ms |
| combined              |      4.43 ms |      14.81 ms |   28.87 ms |
| workspace             |      4.28 ms |      13.80 ms |   30.11 ms |
| score-only            |      4.31 ms |      13.92 ms |   29.19 ms |
| typed-map             |      4.28 ms |      13.58 ms |   28.68 ms |
| mixed-rows            |      4.28 ms |      13.98 ms |   29.02 ms |
| mixed-inputs          |      4.46 ms |      13.98 ms |   29.16 ms |
| mixed-both            |      4.30 ms |      13.99 ms |   28.68 ms |
| truncated9            |      3.30 ms |      12.57 ms |   27.97 ms |
| cached-reference      |      2.42 ms |       7.35 ms |   14.95 ms |
| cached-score          |      2.12 ms |       6.95 ms |   13.96 ms |
| wasm-scalar64         |      4.46 ms |      13.22 ms |   30.10 ms |
| wasm-simd64           |      3.47 ms |      11.96 ms |   28.31 ms |
| wasm-indexed64        |      2.13 ms |      10.03 ms |   25.61 ms |
| wasm-score64          |      1.77 ms |       9.76 ms |   24.23 ms |
| wasm-typed64          |      1.92 ms |       9.62 ms |   24.75 ms |
| wasm-resident64       |      3.52 ms |      11.69 ms |   26.53 ms |
| wasm-simd32           |      3.00 ms |      11.49 ms |   27.81 ms |
| wasm-score32          |      1.30 ms |       8.83 ms |   23.19 ms |
| wasm-cached64         |      2.71 ms |       7.09 ms |   15.36 ms |
| wasm-cached-indexed64 |      1.40 ms |       5.52 ms |   13.14 ms |
| wasm-cached-typed64   |      1.28 ms |       5.17 ms |   12.84 ms |
| wasm-cached-score64   |      1.11 ms |       5.08 ms |   12.89 ms |

![实测的精确结果方案，各自的所有权与复用约定不同](assets/precision-speed.svg)

基线在本实验中重新测量；不要用早期研究的计时相除来声称前后加速比。共享主机的负载、GC 和 JIT 行为都会影响结果。

## 各项改动如何组合

```mermaid
flowchart TD
  A[Author-reference Gaussian] --> B[Fused preparation and reusable workspace]
  B --> C[Float64 SIMD]
  C --> D[Indexed number-array map]
  C --> E[Owned Float64 map]
  C --> F[Score only]
  C --> G[Cache reference pixels and two moments]
  G --> H[Indexed number-array map]
  G --> I[Owned Float64 map]
  G --> J[Score only]
```

- **combined** = 融合的 MATLAB/方框预处理 + 静态展开的 11 抽头滤波 + 在生成相似度图时累加平均值。
- **workspace** 增加可复用的预处理图像缓冲区和矩缓冲区，同时返回新建的 number 数组。**typed-map** 改为返回新建且拥有所有权的 Float64Array；**score-only** 不返回相似度图。复用缓冲区绝不会覆盖之前已返回的结果。
- **cached-reference** 另外保存不可变的参考图像预处理样本及其两个滤波后的矩。每次对比仍会预处理新图像，并重新计算会变化的三个矩。**cached-score** 在此基础上只输出分数。参考图像的初始化和缓存占用单独报告。
- **wasm-simd64** 组合了持久实例、可复用的线性内存、融合预处理和显式的双通道 Float64 SIMD。两份 RGBA 复制以及转换为拥有所有权的 JavaScript number 数组都计入时间。**wasm-typed64** 改为复制到拥有所有权的 Float64Array；**wasm-score64** 只返回标量。
- **wasm-indexed64** 保留普通的 number 数组输出，但用按索引读回取代基于迭代器的 Array.from 转换。**wasm-cached-indexed64** 再加上参考图像缓存。这个适配层改动不改变数学计算，也不改变输出类型。
- **wasm-cached64**、**wasm-cached-typed64** 和 **wasm-cached-score64** 在实际的 Float64 SIMD 实现上加入参考图像预处理与两个矩的缓存。它们的组合提速是直接测得的；不要把各项单独的加速比相乘。
- **wasm-resident64** 对已常驻且未改变的输入缓冲区省去重复的 RGBA 复制。它用于诊断另一种输入约定，不是普通的调用方缓冲区 API。

缓存版 JS 除临时工作区外，大约占用一个预处理后的 Float64 参考平面和两个滤波后的 Float64 平面。WASM 内存存放输入副本、预处理样本、临时缓冲区、可选缓存和输出，按页增长，并保持在其峰值。这是用常驻内存换取更少的分配和 GC 压力。异步并发和变化的参考图像需要相互独立的上下文，或显式地使缓存失效。

## 只关心最终分数时

用户倾向于优先保证平均分数，并让附加输出变为可选。精确的仅分数路径计算的局部窗口与完整路径完全相同，池化顺序也相同；它们不会少采样窗口，也不会近似 SSIM。省略相似度图可以避免为其输出分配内存、写入和复制。原型在计算分数时仍需要矩的临时缓冲区。

| 仅分数配置          | 256×256 噪声 | 1080p 界面 | 最大平均分数偏差 |
| ------------------- | -----------: | ---------: | ---------------: |
| score-only          |      4.31 ms |   29.19 ms |                0 |
| cached-score        |      2.12 ms |   13.96 ms |                0 |
| wasm-score64        |      1.77 ms |   24.23 ms |                0 |
| wasm-cached-score64 |      1.11 ms |   12.89 ms |                0 |
| wasm-score32        |      1.30 ms |   23.19 ms |          1.97e-5 |

保留熟悉的带 `mssim` 的结果对象，同时让 `ssim_map` 按需返回，可以让只读取分数的使用方不受影响。改变标量结果的包装方式，或去掉一个很小的计时字段，不太可能带来去掉一张大相似度图所对应的收益。相似度图的生成应继续提供，用于诊断和内部的完整相似度图验证。JavaScript 仅分数原型还换用了不同的预处理和滤波实现，在部分样例上变慢；它的数字不能单独体现去掉相似度图的开销。配对的 SIMD 完整相似度图行与仅分数行展示的是实际组合实现的取舍。这项研究没有改变任何公开 API 或默认值。

## 初始化与体积

| WASM 配置     | 原始字节数 | Gzip 字节数 | 首个样例初始化中位数 | 首次调用中位数 |
| ------------- | ---------: | ----------: | -------------------: | -------------: |
| wasm-scalar64 |       5113 |        2154 |              1.22 ms |        1.31 ms |
| wasm-simd64   |       5683 |        2672 |              1.27 ms |        1.32 ms |
| wasm-simd32   |       9448 |        4071 |              1.64 ms |        1.60 ms |
| wasm-cached64 |      11788 |        5447 |              2.12 ms |        4.53 ms |

WASM 的编译与实例化以及缓存初始化不计入预热后计时，单独记录。首次调用包括最初的临时缓冲区和内存增长。输入文件获取和网络传输没有测量。少量很小的一次性对比可能无法摊薄这些开销。编译器为 Clang 19.1.7，未启用 fast-math，并禁用浮点收缩；标量对照组禁用了标量自动向量化。可选的 WASM 原型不包含在 npm 使用方安装的包中。

## 浏览器检查与计时

| 引擎                  | 实验                  | 相对该引擎基线的速度范围 | 合成图像上的最大相似度图偏差 |
| --------------------- | --------------------- | -----------------------: | ---------------------------: |
| chromium 159.0.8154.6 | workspace             |               0.98–1.01× |                            0 |
| chromium 159.0.8154.6 | typed-map             |               0.92–0.99× |                            0 |
| chromium 159.0.8154.6 | cached-reference      |               1.54–1.73× |                            0 |
| chromium 159.0.8154.6 | wasm-simd64           |               1.46–1.58× |                            0 |
| chromium 159.0.8154.6 | wasm-indexed64        |               1.87–2.30× |                            0 |
| chromium 159.0.8154.6 | wasm-typed64          |               1.97–2.25× |                            0 |
| chromium 159.0.8154.6 | wasm-score64          |               2.05–2.42× |                            0 |
| chromium 159.0.8154.6 | wasm-cached-typed64   |               3.39–3.45× |                            0 |
| chromium 159.0.8154.6 | wasm-cached-indexed64 |               3.50–3.69× |                            0 |
| chromium 159.0.8154.6 | wasm-cached-score64   |               3.75–4.04× |                            0 |
| firefox 159.0         | workspace             |               1.00–1.33× |                            0 |
| firefox 159.0         | typed-map             |               1.14–1.50× |                            0 |
| firefox 159.0         | cached-reference      |               1.60–2.00× |                            0 |
| firefox 159.0         | wasm-simd64           |               1.78–2.00× |                            0 |
| firefox 159.0         | wasm-indexed64        |               1.81–2.48× |                            0 |
| firefox 159.0         | wasm-typed64          |               2.67–3.00× |                            0 |
| firefox 159.0         | wasm-score64          |               2.67–3.43× |                            0 |
| firefox 159.0         | wasm-cached-typed64   |               3.84–4.57× |                            0 |
| firefox 159.0         | wasm-cached-indexed64 |               4.00–4.80× |                            0 |
| firefox 159.0         | wasm-cached-score64   |               4.57–5.65× |                            0 |
| webkit 27.2           | workspace             |               1.50–2.10× |                            0 |
| webkit 27.2           | typed-map             |               1.41–2.10× |                            0 |
| webkit 27.2           | cached-reference      |               2.25–4.00× |                            0 |
| webkit 27.2           | wasm-simd64           |               1.00–1.75× |                            0 |
| webkit 27.2           | wasm-indexed64        |               1.33–2.10× |                            0 |
| webkit 27.2           | wasm-typed64          |               1.20–2.00× |                            0 |
| webkit 27.2           | wasm-score64          |               1.50–2.00× |                            0 |
| webkit 27.2           | wasm-cached-typed64   |               2.00–3.50× |                            0 |
| webkit 27.2           | wasm-cached-indexed64 |               2.00–3.50× |                            0 |
| webkit 27.2           | wasm-cached-score64   |               2.40–3.50× |                            0 |

浏览器测量使用 3 轮轮换，每轮 8 次预热和 12 个批量样本（目标 8 ms，每个样本最多 32 次调用），每轮为每种实现打开新页面，图像为 64、256、513 尺寸的合成图像。对计时器精度敏感的极小用例保留在原始数据中，不计入速度范围表。Node 上的准确性检验覆盖作者的全部数据集；浏览器检查只覆盖上述合成样例，不覆盖全部数据集，也不是在真正的 Safari 上运行。它们测试的是库的计算内核，不是对可视化演示的评审。

## 建议

普通 API 优先采用经过实测的精确变体。可复用上下文、固定参考图像缓存、类型化相似度图和仅分数调用是各自独立的易用性与 API 决策，所有权和初始化开销各不相同。Float64 SIMD 可以作为按需启用的资源来评估，并以同步 JavaScript 实现作为回退。近似变体需要为平均分数误差和相似度图误差都设定明确的容差，并在应用层面重新审视阈值；仅看平均准确性或速度并不够。忠于作者的默认实现不能悄悄改变支撑范围或精度。

## 复现

在源码检出目录中，使用已构建的基线和现有的开发依赖：

```sh
node benchmarks/precision/check.mjs
node benchmarks/precision/accuracy.mjs
node benchmarks/precision/benchmark.mjs
PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS=1 SSIM_WEBKIT_EXECUTABLE=/tmp/ssim-webkit-launch node benchmarks/precision/browser.mjs
node scripts/report-precision.mjs
```

WebKit 包装变量只用于这台主机；普通环境使用已安装的 Playwright 引擎。重新生成内核或重新构建 WASM 会改变源码指纹，需要重新验证和测量。使用 `generate.mjs` 和 `build-wasm.mjs`，并让 `SSIM_CLANG` 和 `SSIM_WASM_LD` 指向 Clang/wasm-ld 工具链；不需要系统级安装，也不需要生产依赖。所有工作都在本地完成；没有推送或发布任何内容。
