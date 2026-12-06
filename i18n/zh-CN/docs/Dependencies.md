<!-- i18n source=550eca194319 -->

# 依赖

发布的包没有运行时依赖。本页列出的所有内容都用于构建、测试或测量这个库。它们都不会进入 npm 压缩包，`npm run test:package` 会检查这一点。

## 开发工具

根包有十四个开发依赖：TypeScript 和 typescript-eslint、ESLint、Prettier、esbuild、Playwright、Canvas、用于网站的 marked 和 highlight.js，以及两个固定版本的 SSIM.js 参考构建，用于回归检查。

- Canvas 负责解码仓库中的 JPEG、GIF 和 BMP 测试文件。只用一个解码器，可以让每个已记录分数背后的像素保持不变。
- TypeScript 固定在 6.0.3。typescript-eslint 8.74.0 支持低于 6.1 的 TypeScript。
- `@types/node` 停留在 Node 22 系列，这样类型声明会按支持的最低运行时版本检查。测试也在 Node 24 和 26 上运行。

2026-12-05，`npm audit` 未在根 lockfile 中报告已知漏洞。

## 对比用的库

其他库只安装在带有各自 lockfile 的私有包中。

| 文件夹                    | 内容                                                | 使用者                              |
| ------------------------- | --------------------------------------------------- | ----------------------------------- |
| `benchmarks/libraries`    | 其他 SSIM 库，以及 SSIM.js 3.5.0 和 4.0.1           | [速度对比](Comparison.md)和演练场   |
| `benchmarks/competitors`  | 用于已记录的准确性和计时报告的 SSIM 库与像素差异库  | [参考保真度](Reference-fidelity.md) |
| `benchmarks/applications` | ODiff 4.5.0、Resemble.js 5.0.0 和 looks-same 10.0.1 | [应用研究](Applications.md)         |

2026-12-05，`npm audit` 未在 `benchmarks/libraries` 中报告已知漏洞。另外两个文件夹把审计结果与各自的结果放在一起：[competitors](benchmarks/dependency-audit.json)、[applications](../benchmarks/applications/results/dependency-audit.json)。

## 可选的 Python 环境

两个固定版本的 Python 环境用于研究脚本。构建、测试或使用这个库都不需要它们。

- `generate/reference-requirements.txt`：NumPy、SciPy 和 xlrd，用于导出作者的分数文件，并分析与人类评分的一致程度。
- `benchmarks/competitors/python-requirements.txt`：独立的科学计算滤波实现，用于交叉检查。

构建或使用 SSIM.js 不需要 Rust、Go 或 WebAssembly 工具链。
