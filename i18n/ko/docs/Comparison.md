<!-- i18n source=eac0d124d350 LIBRARY_SPEED=b8d36ff53610 -->

# 다른 SSIM 라이브러리와 비교한 속도

SSIM.js의 실행 시간을 널리 쓰이는 다른 JavaScript SSIM 라이브러리, 그리고 SSIM.js 자신의 이전 릴리스와 비교해 측정합니다. 모든 라이브러리는 같은 디코딩된 픽셀을 받고, 11×11 윈도우에 대한 평균 SSIM 점수를 반환합니다. [홈페이지](https://obartra.github.io/ssim/#speed-section)는 이 수치를 그래프로 보여 주고, 같은 측정을 브라우저에서 다시 실행합니다.

## 결과

<!-- LIBRARY_SPEED:START -->

| 라이브러리                         | 종류          | 1920×1080 스크린샷 | 1024×768 사진 | 256×256 썸네일 |
| ---------------------------------- | ------------- | -----------------: | ------------: | -------------: |
| SSIM.js Weber                      | 박스 SSIM     |               18.2 |          5.97 |           1.03 |
| SSIM.js Gaussian                   | Gaussian SSIM |               26.4 |          17.7 |           4.58 |
| @blazediff/ssim Hitchhiker’s, 평균 | 블록 SSIM     |               67.5 |          22.0 |           1.77 |
| image-ssim                         | 블록 SSIM     |               92.9 |          13.9 |          0.938 |
| @blazediff/ssim Gaussian           | Gaussian SSIM |                135 |          48.6 |           10.7 |
| ssim.js 4.0.1                      | 이전 SSIM.js  |                515 |           107 |           21.9 |
| ssim.js 3.5.0                      | 이전 SSIM.js  |                540 |           105 |           13.8 |

비교 1회에 걸리는 시간의 중앙값(밀리초)이며, 첫 번째 이미지 쌍에서 빠른 순서로 정렬했습니다. 2026-12-05에 Node 22.23.5, Intel Xeon Processor @ 2.30GHz에서 기록했습니다. 버전: ssim.js 5.0.1, @blazediff/ssim 2.0.0, image-ssim 0.2.0, ssim.js 이전 릴리스 3.5.0과 4.0.1.

<!-- LIBRARY_SPEED:END -->

[원시 보고서](benchmarks/library-speed.json)에는 각 이미지 쌍에 대한 모든 라이브러리의 점수, 입력 해시, 샘플 수가 들어 있습니다.

## 대상 라이브러리

npm에서 한 주에 1,000회 이상 다운로드가 기록된 라이브러리를 포함합니다. 2026년 11월 28일부터 12월 4일까지의 주간 수치는 다음과 같습니다.

| 패키지          | 주간 다운로드 | 포함 여부              |
| --------------- | ------------: | ---------------------- |
| image-ssim      |     7,728,846 | 예                     |
| ssim.js         |     1,480,112 | 예, 3.5.0과 4.0.1 포함 |
| @blazediff/ssim |        51,553 | 예, 두 모드 모두       |
| @4bitlabs/ssim  |            15 | 아니요                 |
| ssim-ts         |            11 | 아니요                 |
| ssim-grey       |             6 | 아니요                 |

다음 두 종류의 도구는 사용량과 관계없이 제외합니다.

- pixelmatch 같은 픽셀 비교 도구. 바뀐 픽셀 수를 세는 도구로 하는 일이 다르므로, 그 실행 시간은 SSIM에 대해 아무것도 말해 주지 않습니다. [활용 연구](Applications.md)는 각 종류의 도구가 무엇을 검출하는지 비교합니다.
- 네이티브 바인딩과 WebAssembly 빌드. 설치 방식과 플랫폼 제약이 따로 있는 컴파일된 코드입니다. 이 페이지는 JavaScript를 JavaScript와 비교합니다.

## 결과 읽는 법

라이브러리들은 세 종류의 SSIM을 계산합니다.

| 종류          | 윈도우                                                   | 행                                         |
| ------------- | -------------------------------------------------------- | ------------------------------------------ |
| Gaussian SSIM | 가중치가 있는 11×11, 저자들이 공개한 설정                | SSIM.js Gaussian, @blazediff/ssim Gaussian |
| 박스 SSIM     | 균일, 모든 위치                                          | SSIM.js Weber                              |
| 블록 SSIM     | 균일, 겹치지 않음, 그래서 이미지당 윈도우 수가 훨씬 적음 | image-ssim, @blazediff/ssim Hitchhiker’s   |

- 모든 행은 11×11 윈도우에 대한 평균 SSIM입니다. 다른 옵션은 각 라이브러리의 기본값을 유지합니다. SSIM.js의 두 알고리즘과 @blazediff/ssim Gaussian은 SSIM 저자들의 권장에 따라 큰 이미지를 줄인 뒤 점수를 매깁니다. 블록 방식 라이브러리는 전체 해상도를 블록 단위로 계산합니다.
- @blazediff/ssim의 Hitchhiker's 모드는 기본적으로 변동을 기준으로 풀링합니다. 국소 점수의 `1 - stddev/mean`을 반환하며, 이는 다른 통계량입니다. 여기서는 단순 평균을 위한 자체 옵션인 `covPooling: false`로 실행해 같은 조건으로 비교합니다. 저자들의 이미지에서는 기본 풀링이 평균보다 사람 평가를 더 잘 따라갑니다. LIVE에서 0.931 대 0.928, IVC에서 0.844 대 0.808입니다. [정확도 보고서](benchmarks/library-accuracy.json)에 두 설정이 모두 기록되어 있습니다.
- 시간이 더 짧다고 해서 두 점수를 서로 바꿔 쓸 수 있는 것은 아닙니다. 윈도우가 다르면 수치도 다릅니다. [알고리즘 선택](Algorithms.md)에서 Gaussian과 Weber 사이의 측정된 절충을 확인할 수 있습니다.
- ssim.js 3.5.0은 지금의 Weber에 해당하는 것을 계산하며 같은 점수를 반환합니다. ssim.js 4.0.1은 이전 Gaussian을 계산하며, 그 점수는 현재 점수와 조금 다릅니다.

## 정확도

같은 라이브러리를 같은 설정으로 실행해, SSIM 저자들이 결과를 공개한 이미지 쌍 1,167개에도 점수를 매깁니다. `npm run benchmark:accuracy`는 각 라이브러리가 공개된 점수에서 얼마나 떨어져 있는지, 그리고 LIVE와 IVC의 사람 평가를 얼마나 잘 따라가는지를 기록합니다. [홈페이지](https://obartra.github.io/ssim/#accuracy)에 표가 있고, [원시 보고서](benchmarks/library-accuracy.json)에 모든 수치가 있습니다. SSIM.js Gaussian이 일치하는 이유는 [참조 구현 충실도](Reference-fidelity.md)에서 설명합니다.

## 방법

- 입력: 이미 메모리에 있는 디코딩된 RGBA 픽셀이며, 모든 라이브러리에 동일합니다. 임포트, 이미지 디코딩, 프로세스 시작은 타이머 밖에 있습니다.
- 이미지 쌍 3개는 산술 연산으로 만들어서 Node와 모든 브라우저가 같은 픽셀로 시간을 잽니다. 컨트롤 하나가 바뀐 1920×1080 스크린샷, 모든 픽셀이 바뀐 1024×768 사진 형태의 이미지, 모든 픽셀이 바뀐 256×256 썸네일입니다.
- 각 라이브러리는 라운드마다 새 프로세스에서 실행되고, 라운드 사이에 순서가 돌아갑니다. 호출은 먼저 워밍업한 뒤 약 8 ms 단위의 묶음으로 샘플링합니다. 수치는 전체 샘플의 중앙값입니다.
- 기기 하나와 이미지 쌍 3개로 모든 기기나 작업 부하를 설명할 수는 없습니다. 사용하는 기기에서 직접 실행해 보세요.

## 재현

```sh
npm ci
npm run build
npm ci --prefix benchmarks/libraries
npm run benchmark:libraries
```

라이브러리 버전은 `benchmarks/libraries`에 고정되어 있으며 npm 패키지에는 포함되지 않습니다. 이미지 쌍은 `demo/speed-fixtures.mjs`에, 어댑터는 `demo/speed-adapters.mjs`에 있습니다. 사이트와 이 보고서는 두 파일을 함께 사용합니다.
