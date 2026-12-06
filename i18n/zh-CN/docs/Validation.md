<!-- i18n source=e7a958bb10ff -->

# SSIM.js 如何检验

每次发布都通过同样的关卡。下面每一项都写明它与什么比较，以及如何运行。

## 已发表分数

`npm run validate:reference` 对 SSIM 作者发表过结果的每一对图像计算分数：982 条 LIVE 记录和 185 张 IVC 图像。全部 1,167 个 Gaussian 分数与发表值的差都必须在 10<sup>−10</sup> 以内。实测最大差为 8.17 × 10<sup>−14</sup>。在解码任何图像之前，先验证源文件哈希和评分顺序。[参考保真度](Reference-fidelity.md) 给出了方法和原始报告。

## 独立公式

单元测试不借助本库来推导期望值：

- 常量图像的亮度项有闭式解。它在小窗口上检查，也在 181、182 和 256 像素的窗口上检查，这些宽度下求和有溢出的风险。
- 对比度反转的棋盘格有一个可以手算推导的负分数。它在偶数和奇数 Gaussian 窗口的每个相似度图位置上检查。
- 对每个窗口直接重新计算局部矩，并与可分离实现和滚动求和实现比较，输入包括小数值和非正方形图像。
- 打包的灰度转换对全部 16,777,216 种 RGB 颜色都做了检查。

`npm test` 运行 89 个测试。`npm run test:coverage` 要求核心代码的行、分支和函数覆盖率达到 100%，由 V8 在构建产物上测量。

## Weber 回归语料

`npm run validate:corpus` 在有索引的图像对上，把 Weber 的分数和完整相似度图与一个锁定的参考构建比较，差值须在 10<sup>−12</sup> 以内。CI 运行 269 对分层抽样的图像对。发布工作流加上 `--all-live`，运行全部 1,201 对：982 对 LIVE、195 对 IVC 和 24 对宽高比测试，相似度图数值共 190,615,194 个。实测最大差值在相似度图数值上为 2.2 × 10<sup>−16</sup>，在平均分数上为 1.8 × 10<sup>−14</sup>。如果编译后的打包产物在运行期间发生变化，命令会拒绝写出报告。

## 浏览器

`npm run test:browser` 通过 Playwright 在 Chromium、Firefox 和 WebKit 中运行 ESM 构建和脚本构建。分数和完整相似度图在各引擎之间的差须在 10<sup>−12</sup> 以内。同一次运行还会原样执行指南中的浏览器、worker 和加载器示例。WebKit 是 Safari 的引擎，不是 Safari 本身：`npm run test:safari` 在 macOS 上驱动 Safari，CI 也在 macOS 上运行它。

## 发布的包

`npm run test:package` 打包本库，把 tarball 安装到一个空项目中，再分别以 ESM、CommonJS 和通过打包工具的方式导入。它还会原样运行 README 中的快速上手代码。CI 在 Node 22、24 和 26 上，以及在 Windows 和 macOS 上重复这一检查。

## 报告

把数据写入文档的脚本，会先从原始样本重新计算每个中位数和汇总值；如果打包产物、输入或测试框架在运行后发生了变化，脚本就会停止。测试会故意篡改已记录的报告，例如删除样本、改动哈希、放宽容差，并要求每份被篡改的报告都被拒绝。

## 网站

`npm run test:site` 构建每个页面，检查每个本地链接、锚点和资源，然后在浏览器中驱动演练场、探索器、准确度表格和速度对比。
`npm run test:demo` 在构建好的打包产物上运行基准测试 worker。

## 运行全部检查

```sh
npm ci
npm run lint
npm run build
npm run typecheck
npm test
npm run test:coverage
npm run test:package
npx playwright install --with-deps chromium firefox webkit
npm run test:browser
npm run test:site
```
