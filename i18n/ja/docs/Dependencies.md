<!-- i18n source=550eca194319 -->

# 依存関係

公開しているパッケージにはランタイム依存関係がありません。このページにあるものはすべて、ライブラリのビルド、テスト、計測に使うものです。npm の tarball にはどれも含まれず、`npm run test:package` でそれを確かめています。

## 開発ツール

ルートのパッケージには 14 個の開発用依存関係があります。TypeScript と typescript-eslint、ESLint、Prettier、esbuild、Playwright、Canvas、サイト用の marked と highlight.js、リグレッションチェック用に固定した SSIM.js のリファレンスビルド 2 つです。

- Canvas は、リポジトリに含まれる JPEG、GIF、BMP のフィクスチャをデコードします。デコーダーを 1 つに保つことで、記録したすべてのスコアの元になるピクセルが同じになります。
- TypeScript は 6.0.3 のままにしています。typescript-eslint 8.74.0 が対応するのは 6.1 未満の TypeScript です。
- `@types/node` は Node 22 系のままにしています。これにより、型宣言をサポート対象の最小のランタイムに対してチェックできます。テストは Node 24 と 26 でも実行しています。

2026-12-05 時点で、`npm audit` はルートのロックファイルについて既知の脆弱性を報告していません。

## 比較対象のライブラリ

他のライブラリは、それぞれ専用のロックファイルを持つ非公開のパッケージにだけインストールしています。

| フォルダー                | 内容                                                                 | 使用箇所                                        |
| ------------------------- | -------------------------------------------------------------------- | ----------------------------------------------- |
| `benchmarks/libraries`    | 他の SSIM ライブラリと、SSIM.js 3.5.0 および 4.0.1                   | [速度の比較](Comparison.md)とプレイグラウンド   |
| `benchmarks/competitors`  | 記録済みの精度と時間のレポートに使う SSIM とピクセル差分のライブラリ | [リファレンスへの忠実度](Reference-fidelity.md) |
| `benchmarks/applications` | ODiff 4.5.0、Resemble.js 5.0.0、looks-same 10.0.1                    | [用途別の調査](Applications.md)                 |

2026-12-05 時点で、`npm audit` は `benchmarks/libraries` について既知の脆弱性を報告していません。他の 2 つのフォルダーは、監査の結果をそれぞれの結果の横に記録しています：[competitors](benchmarks/dependency-audit.json)、[applications](../benchmarks/applications/results/dependency-audit.json)。

## 任意の Python 環境

研究用のスクリプトのために、バージョンを固定した Python 環境が 2 つあります。どちらも、ライブラリのビルド、テスト、使用には必要ありません。

- `generate/reference-requirements.txt`：NumPy、SciPy、xlrd。著者のスコアファイルの書き出しと、人の評価との一致の分析に使います。
- `benchmarks/competitors/python-requirements.txt`：クロスチェックに使う、独立した科学計算用のフィルター。

SSIM.js のビルドや使用に、Rust、Go、WebAssembly のツールチェーンは必要ありません。
