<!-- i18n source=964e03c8c6df -->

# 문체

SSIM.js는 측정하는 방식 그대로 글을 씁니다. 평이하게, 수치를 붙이고, 한계를 밝힙니다.

이 페이지는 그 문체를 정의합니다. 적용 대상은 사이트, README, 패키지 설명, 인터페이스 문구, 오류 메시지입니다.

## SSIM.js를 소개하는 방법

다음 문장은 쓰인 그대로 사용합니다. 페이지마다 바꿔 말하지 않습니다.

| 길이     | 문장                                                                                                                                                                                                                                                                                                           |
| -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 태그라인 | Structural image similarity for JavaScript                                                                                                                                                                                                                                                                     |
| 한 문장  | SSIM.js gives two images one similarity score and a map of where they differ.                                                                                                                                                                                                                                  |
| 한 단락  | SSIM.js is a JavaScript library that measures structural similarity (SSIM) between two images. It returns one score and, on request, a map of where the images differ. It runs in Node.js and browsers with no runtime dependencies, and its default algorithm reproduces the authors’ 1,167 published scores. |

## 출처

대규모 오픈 소스 프런트엔드 프로젝트는 모두 같은 방식으로 자신을 소개합니다. 대상의 이름과 용도를 밝히는 한 줄입니다.

| 프로젝트   | 프로젝트 자체의 한 줄                             |
| ---------- | ------------------------------------------------- |
| React      | “The library for web and native user interfaces”  |
| Next.js    | “The React Framework for the Web”                 |
| Vite       | “The Build Tool for the Web”                      |
| Astro      | “The web framework for content-driven websites”   |
| TypeScript | “TypeScript is JavaScript with syntax for types.” |
| Biome      | “One toolchain for your web project”              |

이 사이트들에는 공통된 습관이 세 가지 더 있습니다. 섹션 제목은 독자에게 주는 지시입니다. 버튼은 여는 페이지의 이름을 밝힙니다. 속도나 호환성에 대한 주장에는 그 비율이나 측정한 머신이 붙습니다.

일부 사이트는 “blazing”이나 “versatile” 같은 형용사에도 기댑니다. 측정 라이브러리는 그런 형용사를 쓸 수 없으므로, SSIM.js는 구조는 그대로 두고 형용사를 수치로 바꿉니다.

## 규칙

1. **무엇인지부터 말합니다.** 페이지는 위의 문장 중 하나로 시작하거나, 같은 방식으로 만든 문장으로 시작합니다. 대상을 말하고, 이어서 용도를 말합니다.
2. **동사를 앞세웁니다.** 독자가 무엇을 해야 하는지, 무엇이 일어나는지 알려 줍니다. 독자는 “you”로 부릅니다. 주어는 SSIM.js나 대상 자체이며, “we”는 쓰지 않습니다.
3. **문장은 짧게, 현재 시제로 씁니다.** 긴 문장 하나보다 짧은 문장 두 개가 낫습니다. 불완전한 문장은 제목에만 씁니다.
4. **수치를 붙입니다.** 크기, 속도, 정확도에 대한 주장에는 수치와 조건이 따라야 합니다. 측정하지 않았다면 주장하지 않습니다. 다음 단어는 옆에 수치가 없으면 쓰지 않습니다: fast, faster, small, accurate, robust, simple, easy, just, carefully, very.
5. **주장 옆에 한계를 밝힙니다.** “A score is not a percentage.” “Agreement to floating-point precision, not a promise of bitwise identity.”
6. **한 대상에는 한 이름을 씁니다.** 아래 용어집을 따릅니다.
7. **레이블은 무엇이 일어나는지 말합니다.** 동사와 목적어로, 문장형 대소문자로 씁니다: “Compare images”, “Load image”, “Read the guide”. 오류 메시지는 복구하는 방법을 알려 줍니다.
8. **과거가 아니라 현재를 씁니다.** 대상이 지금 무엇을 하는지 씁니다. 이전 버전과 제거된 옵션은 변경 이력, 업그레이드 가이드, `docs/history`의 보관 자료에 둡니다. 예외가 하나 있으며, 이 예외에는 자체 수치가 따릅니다. 속도 비교는 ssim.js 3.5.0과 4.0.1의 시간을 측정하므로 독자가 업그레이드를 따져 볼 수 있습니다.

## 용어집

| 쓰는 말                           | 가리키는 대상                                                                                        | 쓰지 않는 말                                        |
| --------------------------------- | ---------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| SSIM.js                           | 라이브러리                                                                                           | 본문의 “ssim.js”, “the tool”                        |
| SSIM                              | 지표. 페이지에서 처음 언급할 때는 “structural similarity”라고 씁니다                                 | “SSIM index”                                        |
| score                             | 결과. 처음 언급할 때는 “Mean SSIM”, 코드에서는 `mssim`                                               | “rating”, “percentage”                              |
| similarity map                    | 윈도우별 점수. 코드에서는 `ssim_map`                                                                 | “heatmap”, “local map”, “numeric map”               |
| algorithm                         | Gaussian 또는 Weber. “Profile”은 레퍼런스 페이지에서만, 알고리즘과 그 기본값을 함께 가리킬 때 씁니다 | “mode”, “variant”                                   |
| playground                        | 별도 페이지에 있는 실시간 비교                                                                       | “demo”                                              |
| explorer                          | 홈페이지에서 같은 픽셀 오차를 공유하는 타일                                                          | “widget”, “visualizer”                              |
| the authors                       | Wang, Bovik, Sheikh, Simoncelli. 이들의 코드와 점수는 “the authors’ reference”                       | “upstream”, “the original”                          |
| reference image, comparison image | 두 입력                                                                                              | “first”, “second”                                   |
| Guide, Research                   | 사이트의 두 섹션                                                                                     | “Developer guide”, “Evidence”, “Research & results” |

## 표기 규칙

- 제목과 버튼은 문장형 대소문자로 씁니다.
- 측정하거나 센 것은 숫자로 씁니다: 1,167 scores, 27 samples, 3 rounds.
- 크기는 붙여 씁니다: 11×11 windows, a 256×256 image. 곱셈은 띄어 씁니다: 8.17 × 10<sup>−14</sup>.
- 숫자와 단위 사이는 띄어 씁니다: 3.92 KiB, 12 ms.
- 본문에서는 둥근 따옴표와 아포스트로피를, 코드에서는 곧은 따옴표를 씁니다.
- 느낌표는 쓰지 않습니다.
- 링크 텍스트는 이동할 곳을 밝힙니다. “learn more”가 아니라 “Read the research”라고 씁니다.

## 수정 전과 후

| 수정 전                                                                       | 수정 후                                                                                            | 규칙 |
| ----------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- | ---- |
| We reproduce the authors’ published scores.                                   | SSIM.js reproduces the authors’ 1,167 published scores.                                            | 2, 4 |
| Weber is the faster dense-box alternative.                                    | Weber takes 35% of Gaussian’s time. Its scores differ from the published ones by 0.024 on average. | 4    |
| Dense box windows; the previous default pipeline.                             | Uniform windows computed from rolling sums.                                                        | 8    |
| Images must have matching dimensions. This demo does not resize or crop them. | Load two images with the same dimensions. The playground does not resize or crop.                  | 6, 7 |
| Small library. Carefully checked.                                             | Small library. Checked against the published scores.                                               | 4    |
| Explore the research                                                          | Read the research                                                                                  | 7    |
