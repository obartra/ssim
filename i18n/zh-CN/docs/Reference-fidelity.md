<!-- i18n source=552055363e7a REFERENCE_RESULTS=98ba0c6d970a REFERENCE_CONFORMANCE=a4acfbe7450e REFERENCE_OPINION=89d6b1efbc8a -->

# 对 SSIM 作者参考实现的保真度

默认的 `gaussian` 算法就是作者参考配置。它采用可分离的 Gaussian 实现，并沿用复现作者已发表分数所需的 MATLAB 亮度和降采样约定。

```js
import { ssim } from 'ssim.js'
const result = ssim(referenceRGBA, testRGBA, { ssim: 'gaussian' })
```

这会选择 sigma 为 1.5 的 11×11 Gaussian、总体矩、K1=0.01、K2=0.03、L=255、有效窗口上的平均池化、与 MATLAB 兼容的舍入字节亮度，以及作者的自动尺度选择。显式选项可以覆盖这个配置；覆盖之后，适用的发表参考和设置也随之改变。Alpha 通道会被忽略；比较透明图像之前，先把它们合成好。

`ssim(a, b)` 选择的就是这个配置。`{ ssim: 'weber' }` 选择另一种算法；参见 [选择算法](Algorithms.md)。

## 两个约定决定能否吻合

作者同时发布了 `ssim_index.m`（单尺度）和 `ssim.m`（建议的尺度选择）。从作者处下载的 `ssim.m`、LIVE 分数和 IVC 分数，与本仓库中签入的副本逐字节相同；哈希记录在导出的作者测试数据和报告中。发表值是独立的标准答案，不是本库生成的分数。

一个实现能否复现它们，取决于两个细节：

1. MATLAB 偶数尺寸卷积核的相关原点是 `floor((size(h)+1)/2)`，按从 1 开始的索引计算。对于降采样中使用的 2×2 平均，第一个样本覆盖位置 0 和 1。如果改为覆盖 -1 和 0，并在边界处把 -1 镜像回来，相位就会偏移 1 个像素。这会让平均分数在 LIVE 上变化约 0.047，在 IVC 上变化约 0.122。
2. MATLAB 文档中的灰度系数先参与计算，结果再舍入为字节。如果先把系数舍入到 5 位小数，会留下较小的偏差。

仓库中用 Octave 重建的 `generate/computed_ssim.mat` 也因为同样的原因与发表值不同。因此，与重建结果吻合并不能证明对已发表分数的保真。

来源：[作者的参考实现和已发表分数](https://ece.uwaterloo.ca/~z70wang/research/ssim/)，[2004 年论文](https://ece.uwaterloo.ca/~z70wang/publications/ssim.html)，[MATLAB imfilter 原点](https://www.mathworks.com/help/images/ref/imfilter.html)，[MATLAB rgb2gray 系数](https://www.mathworks.com/help/matlab/ref/rgb2gray.html)。

## 为什么可分离 Gaussian 滤波保持算法不变

对各向同性的 Gaussian，归一化的二维权重可以分解为 `w(x,y) = g(x) g(y)`。因此，先做水平滤波再做垂直滤波，得到的 5 个加权矩与直接二维滤波相同：E[x]、E[y]、E[x²]、E[y²] 和 E[xy]。两者使用同样的总体 SSIM 公式，并对有效的局部分数取算术平均。改变的是计算量，不是 Gaussian 权重。浮点求和顺序可能改变最后几位；不保证逐位相同。显式指定偶数尺寸的 Gaussian 时使用直接卷积核，以保持请求的几何形状。

独立的中心矩测试在小数输入以及奇数和偶数窗口上，检查相似度图的每个局部位置。发表图像检查测试完整的 RGBA 流水线。该配置还保留了参考实现在稳定常数为零时的分段处理。

## 已发表分数的复现

<!-- REFERENCE_RESULTS:START -->

全部 **1,167 项已发表分数比较** 都通过。Gaussian 配置的平均分数最大绝对误差为 **8.17e-14**，平均绝对误差为 **6.08e-15**。这是在浮点精度内的数值复现，不是逐位相等。

| 公开配置                | 平均绝对误差 | 最大绝对误差 |
| ----------------------- | -----------: | -----------: |
| SSIM.js Gaussian        |     6.08e-15 |     8.17e-14 |
| SSIM.js Weber           |       0.0240 |        0.154 |
| BlazeDiff JS Gaussian   |      0.00348 |        0.121 |
| BlazeDiff Rust Gaussian |      0.00348 |        0.121 |
| image-ssim              |       0.0614 |        0.306 |
| BlazeDiff 默认 CoV      |       0.0691 |        0.933 |

![相对作者发表参考的分数误差](assets/reference-fidelity.svg)

<!-- REFERENCE_RESULTS:END -->

LIVE 索引有 982 条记录，其中 203 条是原始图像记录。主观相关性排除这些原始图像，使用全部 779 张失真图像。IVC 有 185 张失真图像；它们的顺序来自原始的 MOS.xls Sheet2，并按记录的精度与提供的每个 MOS 值逐一核对。没有任何分数是通过与计算出的 SSIM 结果比较来重新排序的。

[原始准确度报告](benchmarks/author-reference-node24.json) 记录了编码和解码后的输入哈希、配置选项、源文件哈希和每张图像的输出。其他库在同样的解码 RGBA 字节上使用各自的公开流水线；它们的设置记录在带指纹的适配器中。灰度转换、尺度选择、步长、权重和池化的不同都可能造成与参考分数的偏差；偏差本身并不能证明某个对照库有 bug。

## 解析检查揭示了不同的池化约定

不透明的灰度 RGBA 探针把池化行为与颜色、alpha 和图像解码隔离开。恒定的亮度变化有闭式的平均 SSIM，约为 0.801893；对比度反转的棋盘格的平均 SSIM 为负。

<!-- REFERENCE_CONFORMANCE:START -->

| 解析用例                  | 作者 Gaussian | BlazeDiff 默认 CoV | 同一稀疏 API，平均池化 |
| ------------------------- | ------------: | -----------------: | ---------------------: |
| identity                  |      1.000000 |           1.000000 |               1.000000 |
| constant-luminance-change |      0.801893 |           1.000000 |               0.801893 |
| contrast-reversal         |     -0.996406 |           1.000000 |              -0.996270 |

<!-- REFERENCE_CONFORMANCE:END -->

在锁定的 BlazeDiff 2.0.0 中，默认的 CoV 池化描述的是局部分数的离散程度，而不是它们的算术平均。因此，对这些并不相同的输入，它可能返回 1。用 `{ hitchhikers: { covPooling: false } }` 配置同一个公开稀疏 API，就能恢复平均池化行为；剩下的细小差异来自权重、步长和精度。这是一个具体的理由：应当区分不同的池化约定，而不是把每个结果都称为与参考等价的 SSIM 分数，也不是断定整个库都有错。

回归测试还在 2×2 和 11×11 窗口的每个相似度图位置上，解析地检查棋盘格的精确负分数。没有引入分数截断，也没有编造人工意见标注。[全部解析探针](benchmarks/analytical-conformance-node24.json)。

## 与人类评分的相关性是另一个问题

<!-- REFERENCE_OPINION:START -->

Gaussian 配置复现了两项发表的秩相关结果，包括底层的全精度系数：

| 配置             | LIVE Spearman | LIVE Kendall tau-b | IVC Spearman | IVC Kendall tau-b |
| ---------------- | ------------: | -----------------: | -----------: | ----------------: |
| 作者发表值       |      0.947904 |           0.796291 |     0.901820 |          0.722305 |
| SSIM.js Gaussian |      0.947904 |           0.796291 |     0.901820 |          0.722305 |
| SSIM.js Weber    |      0.946737 |           0.794720 |     0.848942 |          0.660770 |

[完整分析，包括对照库的相关性](benchmarks/author-opinion.json)。

<!-- REFERENCE_OPINION:END -->

LIVE DMOS 取负值，使数值越高表示质量越好；IVC MOS 本身就是这个方向。Spearman 和 Kendall tau-b 衡量排序的一致程度。这里没有拟合 logistic 变换，没有新的主观实验，也不声称两个接近的相关系数中哪一个显著更好。一个变体可以与人类评分高度相关，同时在数值上与作者的算法不同。

## 准确度和速度是两个不同的结论

准确度在上文的 LIVE 和 IVC 上测量。速度在另外的图像对上测量，对比对象是其他 JavaScript SSIM 库：参见 [与其他 SSIM 库的速度对比](Comparison.md)。

站得住的结论要写明参考、输入、设置、容差、测试的库和工作负载。Weber 的均匀量化矩是一种明确的替代方案，不能代替论文中的 Gaussian 配置。参见 [选择算法](Algorithms.md)。

## 复现

```sh
npm ci
npm run build
npm ci --prefix benchmarks/competitors
npm run validate:reference -- --competitors --output /tmp/author-reference.json
npm run validate:conformance -- --output /tmp/analytical.json

python -m venv /tmp/ssim-reference
/tmp/ssim-reference/bin/pip install -r generate/reference-requirements.txt
/tmp/ssim-reference/bin/python scripts/analyze-reference.py --input /tmp/author-reference.json --output /tmp/opinion.json
```

测试和验证读取已提交的作者分数 JSON，不需要 Python。可选的 `scripts/export-reference.py --output /tmp/author-scores.json` 提取未经修改的 MAT 数值，验证源文件哈希和 XLS 顺序，不会隐式写入测试数据。完整的验证命令要求作者分数的最大误差不超过 1e-10。打包产物发生变化时，报告拒绝生成。

报告生成会独立重新计算汇总误差，并拒绝被改动的源脚本、依赖锁文件、主观分析脚本及其依赖，或规范配置的设置。发表的结论不能只依赖报告中声明的摘要字段。
