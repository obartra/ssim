<!-- i18n source=54a4358c3bf7 SPEED_SUMMARY=bdf437779ea5 -->

# 贴近论文。<br>以数据检验。

SSIM.js 复现原作者的 Gaussian SSIM 结果。这是一个可以检验的数值声明，本页就来检验它。SSIM 与人的判断有多一致是另一个问题，本页也用已发表的数据集做了检查。

<div class="metric-grid">
<div><strong>1,167</strong><span>个已发表分数得到复现</span></div>
<div><strong>8.17 × 10<sup>−14</sup></strong><span>最大绝对分数误差</span></div>
<div><strong>964</strong><span>张带人类评分的失真图像</span></div>
</div>

## 结果是否一致？

比较使用的是作者发表的 LIVE 和 IVC 分数，而不是 SSIM.js 生成的数值。全部 1,167 次比较都通过，平均绝对误差为 **6.08 × 10<sup>−15</sup>**。这是浮点精度范围内的一致，不承诺逐位相同。

![作者发表的分数与 SSIM.js 分数的对照图；各点沿恒等线分布](research-plots/fidelity.svg)

<details>
<summary>需要对齐哪些细节？</summary>

默认配置使用 11×11 Gaussian 窗口（sigma 1.5）、总体矩、作者的常数、有效窗口取平均、与 MATLAB 兼容的亮度取整以及自动尺度选择。

只对齐 SSIM 公式是不够的。偶数窗口尺寸的核对齐方式和灰度取整也必须遵循作者的代码，否则分数会偏离已发表的数值。可分离滤波保留全部 Gaussian 抽头，同时减少计算量；独立的中心矩测试负责检查局部分数。

[阅读完整的保真度调查](docs/Reference-fidelity.md)。

</details>

## 它与人眼所见一致吗？

在这两个数据集上，SSIM.js 复现了作者给出的、与人类质量评分之间的等级相关系数。相关系数越高，表示对图像质量的排序与人越一致；它不是预测正确的百分比。

| 数据集 | 失真图像 | 作者的 Spearman | SSIM.js 的 Spearman | 作者 / SSIM.js 的 Kendall tau-b |
| ------ | -------: | --------------: | ------------------: | ------------------------------: |
| LIVE   |      779 |        0.947904 |            0.947904 |                        0.796291 |
| IVC    |      185 |        0.901820 |            0.901820 |                        0.722305 |

![LIVE 和 IVC 上 SSIM 与人类质量评分的对照，每个点代表一张失真图像](research-plots/opinion.svg)

LIVE 的差异意见分数取了相反数，使数值越高表示质量越好；IVC 的平均意见分数本来就是这个方向。相关性分析排除了 LIVE 中 203 条原始图像记录。

<details>
<summary>这些结果能说明什么，不能说明什么</summary>

这些是基于现有数据的描述性结果，不是新的主观实验，也不声称 SSIM 能预测每个人的偏好。分析没有使用拟合的 logistic 变换，也不对方法之间的微小差异声称显著性。截图缺陷、精确的颜色变化和细小的修改需要单独评估。

[完整的相关性分析](docs/Reference-fidelity.md#human-rating-correlation-is-a-separate-question) · [原始系数和协议](docs/benchmarks/author-opinion.json) · [针对具体应用的研究](docs/Applications.md)

</details>

## Weber 放弃了什么？

Weber 是另一种算法：基于滚动求和计算的均匀窗口。在同样的 1,167 对图像上，它的耗时是 Gaussian 的 35%（每次调用中位数 4.7 ms 对 13.0 ms）。它的分数与已发表分数平均相差 0.024，最多相差 0.154。它对图像质量的排序在 LIVE 上与 Gaussian 相差不超过 0.002，在 IVC 上落后。

| 数据集 | 失真图像 | Gaussian Spearman | Weber Spearman | Gaussian Kendall tau-b | Weber Kendall tau-b |
| ------ | -------: | ----------------: | -------------: | ---------------------: | ------------------: |
| LIVE   |      779 |             0.948 |          0.947 |                  0.796 |               0.795 |
| IVC    |      185 |             0.902 |          0.849 |                  0.722 |               0.661 |

按 LIVE 的失真类型划分（Spearman）：

| 失真类型      | 图像数 | Gaussian | Weber |
| ------------- | -----: | -------: | ----: |
| JPEG 2000     |    169 |    0.961 | 0.960 |
| JPEG          |    175 |    0.976 | 0.976 |
| 白噪声        |    145 |    0.969 | 0.960 |
| Gaussian 模糊 |    145 |    0.952 | 0.956 |
| 快速衰落      |    145 |    0.956 | 0.954 |

时间为在已解码像素上只计算分数的调用的中位数，在 2.30 GHz 的 Intel Xeon 上使用 Node 22.23 测得。绝对耗时取决于机器和图像尺寸。

[选择算法](docs/Algorithms.md) · [原始报告](docs/benchmarks/algorithm-choice.json)

## 不止一个标准答案

| 检查                        | 保护的内容                                                           |
| --------------------------- | -------------------------------------------------------------------- |
| 已发表的参考分数            | 完整的解码、亮度、尺度和 SSIM 流程。                                 |
| 独立的局部窗口计算          | Gaussian 权重、小数输入、奇数/偶数窗口以及相似度图的每个位置。       |
| 解析边界情况                | 恒等、负分数以及稳定常数为零时的行为。                               |
| 1,201 对图像的 Weber 语料库 | 超过 1.9 亿个相似度图数值，与固定的参考结果比对。                    |
| 包和浏览器检查              | ESM、CommonJS、类型声明、Chromium、Firefox、WebKit 以及真实 Safari。 |

该版本通过 89 项测试，核心代码的行、分支和函数覆盖率均为 100%，并通过完整的语料库和参考检查。覆盖率是一道保障，不能证明正确性。

[SSIM.js 如何检验](docs/Validation.md) · [当前 CI](https://github.com/obartra/ssim/actions)

## 它有多快？

核心库 gzip 后为 **3.92 KiB**，没有运行时依赖。速度取决于图像尺寸、算法和设备。

<!-- SPEED_SUMMARY:START -->

Gaussian 的速度是次快的常用 JavaScript Gaussian SSIM 的 2.3 到 5.1 倍。在 1920×1080 截图和 1024×768 照片上，Weber 的速度是次快的 SSIM 库（不限类型）的 2.3 到 3.7 倍；在 256×256 缩略图上，image-ssim 以 0.94 ms 对 1.03 ms 领先。Weber 的速度是 ssim.js 3.5.0 的 13 到 30 倍，且返回相同的分数。

<!-- SPEED_SUMMARY:END -->

[速度对比](./#speed-section)在三组图像对上绘出每个库的结果，并可在你的浏览器中重新运行。这些是预热后、在已解码图像上返回一个分数的调用。各库预处理图像的方式不同，因此耗时更短并不意味着两者的分数可以互换。

[方法、版本和原始数据](docs/Comparison.md)

## 复现这些证据

```sh
npm ci
npm run build
npm run validate:reference -- --output /tmp/author-reference.json
npm run validate:corpus -- --all-live --output /tmp/ssim-corpus.json
```

参考报告记录输入、源码和构建的哈希值、选项以及每张图像的分数。作者分数的最大误差强制限制为 `1e-10`。人类评分分析使用已发表的意见数据，并检查排序、按并列处理秩次。

[参考来源和复现说明](docs/Reference-fidelity.md#reproduce) · [原始分数报告](docs/benchmarks/author-reference-node24.json) · [基准测试方法](docs/Comparison.md)

基于 [Wang 等人，_Image Quality Assessment: From Error Visibility to Structural Similarity_（2004）](https://ece.uwaterloo.ca/~z70wang/research/ssim/)。数据集、算法和第三方的致谢见[仓库中的许可证](https://github.com/obartra/ssim/tree/master/LICENSES)。
