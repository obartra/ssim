<!-- i18n source=964e03c8c6df -->

# 文风

SSIM.js 的写法与它的测量方式一致：直白，附上数字，并写明局限。

本页定义这种文风。它适用于网站、README、包描述、界面文字和错误信息。

## SSIM.js 如何介绍自己

按原样使用下面这些句子。不要在不同页面上换说法。

| 长度   | 句子                                                                                                                                                                                                                                                                                                           |
| ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 标语   | Structural image similarity for JavaScript                                                                                                                                                                                                                                                                     |
| 一句话 | SSIM.js gives two images one similarity score and a map of where they differ.                                                                                                                                                                                                                                  |
| 一段话 | SSIM.js is a JavaScript library that measures structural similarity (SSIM) between two images. It returns one score and, on request, a map of where the images differ. It runs in Node.js and browsers with no runtime dependencies, and its default algorithm reproduces the authors’ 1,167 published scores. |

## 来源

大型开源前端项目都用同一种方式介绍自己：一句话，说出它是什么、用来做什么。

| 项目       | 它自己的介绍                                      |
| ---------- | ------------------------------------------------- |
| React      | “The library for web and native user interfaces”  |
| Next.js    | “The React Framework for the Web”                 |
| Vite       | “The Build Tool for the Web”                      |
| Astro      | “The web framework for content-driven websites”   |
| TypeScript | “TypeScript is JavaScript with syntax for types.” |
| Biome      | “One toolchain for your web project”              |

这些网站还有三个反复出现的习惯。章节标题是对读者的指示。按钮写明它打开的页面。关于速度或兼容性的说法会附上百分比或运行所用的机器。

其中一些网站也依赖 “blazing”、“versatile” 这类形容词。测量库用不起这些词，所以 SSIM.js 保留这种结构，用数字代替形容词。

## 规则

1. **先说它是什么。** 页面开头使用上面的某一句，或用同样方式构造的句子：先说事物，再说用途。
2. **以动词开头。** 告诉读者要做什么，或会发生什么。用 “you” 称呼读者。主语是 SSIM.js 或事物本身，从不用 “we”。
3. **句子要短，用现在时。** 两个短句胜过一个长句。不完整的句子只用于标题。
4. **附上数字。** 关于体积、速度或准确性的说法要带上数字和条件。没有测量，就不下结论。除非旁边有数字，否则避免使用这些词：fast、faster、small、accurate、robust、simple、easy、just、carefully、very。
5. **在说法旁写明局限。** “A score is not a percentage.” “Agreement to floating-point precision, not a promise of bitwise identity.”
6. **一样东西只用一个名字。** 使用下面的术语表。
7. **标签说明会发生什么。** 动词加宾语，句首大写：“Compare images”、“Load image”、“Read the guide”。错误信息要说明如何恢复。
8. **描述现在的样子，而不是过去的样子。** 说明一样东西现在做什么。早期版本和已移除的选项属于更新日志、迁移指南和 `docs/history` 中的存档。只有一个例外，而且附带它自己的数字：速度对比为 ssim.js 3.5.0 和 4.0.1 计时，以便读者权衡是否升级。

## 术语表

| 写作                              | 指代                                                                           | 不写                                                |
| --------------------------------- | ------------------------------------------------------------------------------ | --------------------------------------------------- |
| SSIM.js                           | 这个库                                                                         | 正文中的 “ssim.js”、“the tool”                      |
| SSIM                              | 这个指标。在一个页面上首次出现时写 “structural similarity”                     | “SSIM index”                                        |
| score                             | 结果。首次出现时写 “Mean SSIM”；代码中为 `mssim`                               | “rating”、“percentage”                              |
| similarity map                    | 各窗口的分数；代码中为 `ssim_map`                                              | “heatmap”、“local map”、“numeric map”               |
| algorithm                         | Gaussian 或 Weber。“Profile” 只用于参考类页面，指一种算法加上它的默认值        | “mode”、“variant”                                   |
| playground                        | 单独页面上的实时对比                                                           | “demo”                                              |
| explorer                          | 首页上共用同一像素误差的那组图块                                               | “widget”、“visualizer”                              |
| the authors                       | Wang、Bovik、Sheikh 和 Simoncelli；“the authors’ reference” 指他们的代码和分数 | “upstream”、“the original”                          |
| reference image, comparison image | 两个输入                                                                       | “first”、“second”                                   |
| Guide, Research                   | 网站的两个板块                                                                 | “Developer guide”、“Evidence”、“Research & results” |

## 书写细节

- 标题和按钮使用句首大写。
- 凡是测量或计数的内容都用阿拉伯数字：1,167 scores、27 samples、3 rounds。
- 尺寸写得紧凑：11×11 windows、a 256×256 image。乘法两侧加空格：8.17 × 10<sup>−14</sup>。
- 数字和单位之间加空格：3.92 KiB、12 ms。
- 正文中使用弯引号和弯撇号。代码中使用直引号。
- 不用感叹号。
- 链接文字写明目的地：“Read the research”，而不是 “learn more”。

## 修改前后

| 修改前                                                                        | 修改后                                                                                             | 规则 |
| ----------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- | ---- |
| We reproduce the authors’ published scores.                                   | SSIM.js reproduces the authors’ 1,167 published scores.                                            | 2, 4 |
| Weber is the faster dense-box alternative.                                    | Weber takes 35% of Gaussian’s time. Its scores differ from the published ones by 0.024 on average. | 4    |
| Dense box windows; the previous default pipeline.                             | Uniform windows computed from rolling sums.                                                        | 8    |
| Images must have matching dimensions. This demo does not resize or crop them. | Load two images with the same dimensions. The playground does not resize or crop.                  | 6, 7 |
| Small library. Carefully checked.                                             | Small library. Checked against the published scores.                                               | 4    |
| Explore the research                                                          | Read the research                                                                                  | 7    |
