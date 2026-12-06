<!-- i18n source=964e03c8c6df -->

# 文体

SSIM.js は、測定するときと同じように書きます。平易に、数値を添えて、限界を明記します。

このページでは、その文体を定めます。対象はサイト、README、パッケージの説明、インターフェースの文言、エラーメッセージです。

## SSIM.js の自己紹介

次の文はそのまま使います。ページごとに言い換えないでください。

| 長さ       | 文                                                                                                                                                                                                                                                                                                             |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| タグライン | Structural image similarity for JavaScript                                                                                                                                                                                                                                                                     |
| 1 文       | SSIM.js gives two images one similarity score and a map of where they differ.                                                                                                                                                                                                                                  |
| 1 段落     | SSIM.js is a JavaScript library that measures structural similarity (SSIM) between two images. It returns one score and, on request, a map of where the images differ. It runs in Node.js and browsers with no runtime dependencies, and its default algorithm reproduces the authors’ 1,167 published scores. |

## 由来

大規模なオープンソースのフロントエンドプロジェクトは、どれも同じ形で自己紹介します。対象の名前と用途を示す 1 行です。

| プロジェクト | そのプロジェクト自身の 1 行                       |
| ------------ | ------------------------------------------------- |
| React        | “The library for web and native user interfaces”  |
| Next.js      | “The React Framework for the Web”                 |
| Vite         | “The Build Tool for the Web”                      |
| Astro        | “The web framework for content-driven websites”   |
| TypeScript   | “TypeScript is JavaScript with syntax for types.” |
| Biome        | “One toolchain for your web project”              |

これらのサイトには、ほかにも 3 つの共通する習慣があります。セクション見出しは読者への指示になっています。ボタンは開くページの名前を示します。速度や互換性の主張には、その割合か、測定したマシンが添えられています。

一部のサイトは “blazing” や “versatile” のような形容詞にも頼っています。測定ライブラリにはそれが許されないため、SSIM.js は構成をそのまま使い、形容詞を数値に置き換えます。

## ルール

1. **まず何であるかを述べます。** ページの冒頭には上記の文のどれか、または同じ形で組み立てた文を置きます。対象を述べ、次に用途を述べます。
2. **動詞から始めます。** 読者が何をするのか、何が起きるのかを伝えます。読者には “you” で呼びかけます。主語は SSIM.js かその対象そのものにし、“we” は使いません。
3. **文は短く、現在形で書きます。** 長い 1 文より短い 2 文のほうが読みやすくなります。断片的な文は見出しにだけ使います。
4. **数値を添えます。** サイズ、速度、精度についての主張には、その数値と条件を付けます。測定がなければ主張しません。次の語は、横に数値がない限り使いません：fast、faster、small、accurate、robust、simple、easy、just、carefully、very。
5. **主張の横に限界を書きます。** “A score is not a percentage.” “Agreement to floating-point precision, not a promise of bitwise identity.”
6. **1 つのものには 1 つの名前を使います。** 下の用語集に従います。
7. **ラベルは何が起きるかを示します。** 動詞と目的語で、センテンスケースにします：“Compare images”、“Load image”、“Read the guide”。エラーは回復の方法を示します。
8. **過去ではなく現在を書きます。** そのものが今何をするのかを書きます。以前のバージョンや削除されたオプションは、変更履歴、移行ガイド、`docs/history` のアーカイブに書きます。例外が 1 つあり、その例外は独自の数値を伴います。速度比較は ssim.js 3.5.0 と 4.0.1 の時間を測定しており、読者がアップグレードを検討できるようにしています。

## 用語集

| 書く語                            | 指すもの                                                                                        | 使わない語                                          |
| --------------------------------- | ----------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| SSIM.js                           | ライブラリ                                                                                      | 本文中の “ssim.js”、“the tool”                      |
| SSIM                              | 指標。ページ内の初出では “structural similarity” と書きます                                     | “SSIM index”                                        |
| score                             | 結果。初出では “Mean SSIM”、コードでは `mssim`                                                  | “rating”、“percentage”                              |
| similarity map                    | ウィンドウごとのスコア。コードでは `ssim_map`                                                   | “heatmap”、“local map”、“numeric map”               |
| algorithm                         | Gaussian または Weber。“Profile” はリファレンスページでのみ、アルゴリズムとその既定値を指します | “mode”、“variant”                                   |
| playground                        | 専用ページにあるライブ比較                                                                      | “demo”                                              |
| explorer                          | ホームページにある、ピクセル誤差が同じタイル                                                    | “widget”、“visualizer”                              |
| the authors                       | Wang、Bovik、Sheikh、Simoncelli。彼らのコードとスコアは “the authors’ reference”                | “upstream”、“the original”                          |
| reference image, comparison image | 2 つの入力                                                                                      | “first”、“second”                                   |
| Guide, Research                   | サイトの 2 つのセクション                                                                       | “Developer guide”、“Evidence”、“Research & results” |

## 表記

- 見出しとボタンはセンテンスケースにします。
- 測定したものや数えたものには数字を使います：1,167 scores、27 samples、3 rounds。
- 寸法は詰めて書きます：11×11 windows、a 256×256 image。乗算は空白を入れて書きます：8.17 × 10<sup>−14</sup>。
- 数値と単位の間には空白を入れます：3.92 KiB、12 ms。
- 本文では曲がった引用符とアポストロフィを使います。コードでは直線の引用符を使います。
- 感嘆符は使いません。
- リンクテキストはリンク先を示します。“learn more” ではなく “Read the research” と書きます。

## 修正前と修正後

| 修正前                                                                        | 修正後                                                                                             | ルール |
| ----------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- | ------ |
| We reproduce the authors’ published scores.                                   | SSIM.js reproduces the authors’ 1,167 published scores.                                            | 2, 4   |
| Weber is the faster dense-box alternative.                                    | Weber takes 35% of Gaussian’s time. Its scores differ from the published ones by 0.024 on average. | 4      |
| Dense box windows; the previous default pipeline.                             | Uniform windows computed from rolling sums.                                                        | 8      |
| Images must have matching dimensions. This demo does not resize or crop them. | Load two images with the same dimensions. The playground does not resize or crop.                  | 6, 7   |
| Small library. Carefully checked.                                             | Small library. Checked against the published scores.                                               | 4      |
| Explore the research                                                          | Read the research                                                                                  | 7      |
