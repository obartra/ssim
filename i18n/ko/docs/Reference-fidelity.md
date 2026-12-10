<!-- i18n source=552055363e7a REFERENCE_RESULTS=98ba0c6d970a REFERENCE_CONFORMANCE=a4acfbe7450e REFERENCE_OPINION=89d6b1efbc8a -->

# SSIM 저자 참조 구현에 대한 충실도

기본 `gaussian` 알고리즘은 저자 참조 프로필입니다. 저자들이 발표한 점수를 재현하는 데 필요한 MATLAB의 휘도 및 다운샘플링 규칙과 함께, 분리 가능한 Gaussian 구현을 사용합니다.

```js
import { ssim } from 'ssim.js'
const result = ssim(referenceRGBA, testRGBA, { ssim: 'gaussian' })
```

이 설정은 sigma 1.5의 11×11 Gaussian, 모집단 모멘트, K1=0.01, K2=0.03, L=255, 유효 윈도우 평균 풀링, MATLAB 호환 방식으로 반올림한 바이트 휘도, 저자들의 자동 스케일 선택을 선택합니다. 옵션을 명시하면 프로필을 덮어쓸 수 있으며, 덮어쓰면 적용되는 발표 참조값과 설정이 달라집니다. 알파는 무시하므로, 투명한 이미지는 비교하기 전에 합성합니다.

`ssim(a, b)`는 이 프로필을 선택합니다. `{ ssim: 'weber' }`는 다른 알고리즘을 선택합니다. [알고리즘 선택](Algorithms.md)을 참고하세요.

## 일치 여부를 결정하는 두 가지 규칙

저자들은 `ssim_index.m`(단일 스케일)과 `ssim.m`(권장 스케일 선택)을 모두 공개합니다. 저자들에게서 내려받은 `ssim.m`, LIVE 점수, IVC 점수는 이 저장소에 체크인된 사본과 바이트 단위로 동일하며, 해시는 내보낸 저자 픽스처와 보고서에 기록되어 있습니다. 발표된 값은 이 라이브러리가 생성한 점수가 아니라 독립적인 정답값입니다.

구현이 그 값을 재현하는지는 두 가지 세부 사항이 결정합니다.

1. MATLAB에서 짝수 크기 커널의 상관 원점은 1부터 세는 인덱스로 `floor((size(h)+1)/2)`입니다. 다운샘플링에 쓰는 2×2 평균에서 첫 번째 샘플은 위치 0과 1을 덮습니다. 대신 -1과 0을 덮고 경계에서 -1을 반사하면 위상이 1픽셀 어긋납니다. 그러면 평균 점수가 LIVE에서 약 0.047, IVC에서 약 0.122 바뀔 수 있습니다.
2. MATLAB 문서에 있는 그레이스케일 계수는 결과를 바이트로 반올림하기 전에 적용합니다. 계수를 먼저 소수점 다섯째 자리로 반올림하면 이보다 작은 차이가 남습니다.

저장소에 있는 Octave 재현본 `generate/computed_ssim.mat`도 같은 이유로 발표된 값과 다릅니다. 따라서 재현본과 일치한다고 해서 발표된 점수에 충실하다는 근거가 되지는 않습니다.

출처: [저자들의 참조 구현과 발표된 점수](https://ece.uwaterloo.ca/~z70wang/research/ssim/), [2004년 논문](https://ece.uwaterloo.ca/~z70wang/publications/ssim.html), [MATLAB imfilter 원점](https://www.mathworks.com/help/images/ref/imfilter.html), [MATLAB rgb2gray 계수](https://www.mathworks.com/help/matlab/ref/rgb2gray.html).

## 분리 가능한 Gaussian 필터링이 알고리즘을 보존하는 이유

등방성 Gaussian에서는 정규화한 2차원 가중치가 `w(x,y) = g(x) g(y)`로 분해됩니다. 따라서 가로 필터와 세로 필터를 차례로 적용하면 직접 2D 필터를 적용할 때와 같은 다섯 가지 가중 모멘트 E[x], E[y], E[x²], E[y²], E[xy]를 계산합니다. 두 방식 모두 같은 모집단 SSIM 수식과 유효한 국소 점수의 산술 평균을 사용합니다. 바뀌는 것은 계산량이지 Gaussian 가중치가 아닙니다. 부동소수점 덧셈 순서 때문에 마지막 비트가 달라질 수 있으며, 비트 단위의 동일성은 약속하지 않습니다. 짝수 Gaussian 크기를 명시하면 직접 커널을 사용하므로 요청한 기하 구조가 유지됩니다.

독립적인 중심 모멘트 테스트는 소수 입력과 홀수/짝수 윈도우에서 국소 맵의 모든 위치를 확인합니다. 발표된 이미지에 대한 검사는 전체 RGBA 파이프라인을 시험합니다. 이 프로필은 안정화 상수가 0일 때 참조 구현이 사용하는 구간별 처리도 그대로 보존합니다.

## 발표된 점수의 재현

<!-- REFERENCE_RESULTS:START -->

**발표된 점수와의 비교 1,167건**이 모두 통과합니다. Gaussian 프로필의 평균 점수 최대 절대 오차는 **8.17e-14**, 평균 절대 오차는 **6.08e-15**입니다. 이는 부동소수점 정밀도 수준의 수치 재현이며, 비트 단위의 동일성은 아닙니다.

| 공개 프로필             | 평균 절대 오차 | 최대 절대 오차 |
| ----------------------- | -------------: | -------------: |
| SSIM.js Gaussian        |       6.08e-15 |       8.17e-14 |
| SSIM.js Weber           |         0.0240 |          0.154 |
| BlazeDiff JS Gaussian   |        0.00348 |          0.121 |
| BlazeDiff Rust Gaussian |        0.00348 |          0.121 |
| image-ssim              |         0.0614 |          0.306 |
| BlazeDiff 기본 CoV      |         0.0691 |          0.933 |

![발표된 저자 참조값 대비 점수 오차](assets/reference-fidelity.svg)

<!-- REFERENCE_RESULTS:END -->

LIVE 인덱스에는 원본 이미지 레코드 203개를 포함해 982개의 레코드가 있습니다. 주관 평가 상관은 이 원본을 제외하고 왜곡 이미지 779장 전부를 사용합니다. IVC에는 왜곡 이미지 185장이 있습니다. 그 순서는 원래의 MOS.xls Sheet2에서 가져오며, 제공된 모든 MOS 값과 기록된 정밀도로 대조해 확인했습니다. 계산한 SSIM 결과와 비교해서 점수의 순서를 바꾼 경우는 없습니다.

[원시 정확도 보고서](benchmarks/author-reference-node24.json)에는 인코딩 전후의 입력 해시, 프로필 옵션, 소스 해시, 이미지별 출력이 기록되어 있습니다. 다른 라이브러리는 같은 디코딩된 RGBA 바이트에 각자의 공개 파이프라인을 사용하며, 그 설정은 지문을 남긴 어댑터에 기록되어 있습니다. 그레이스케일 변환, 스케일 선택, 스트라이드, 가중치, 풀링이 다르면 참조 점수와의 편차가 생길 수 있습니다. 편차 자체만으로 다른 라이브러리에 버그가 있다고 증명되지는 않습니다.

## 해석적 검사로 드러나는 풀링 계약의 차이

불투명 그레이스케일 RGBA 프로브는 색, 알파, 이미지 디코딩과 분리해서 풀링 동작만 확인합니다. 휘도가 일정하게 바뀌면 평균 SSIM은 닫힌 형식으로 약 0.801893이고, 대비를 뒤집은 체커보드는 평균 SSIM이 음수입니다.

<!-- REFERENCE_CONFORMANCE:START -->

| 해석적 사례               | 저자 Gaussian | BlazeDiff 기본 CoV | 같은 희소 API, 평균 풀링 |
| ------------------------- | ------------: | -----------------: | -----------------------: |
| identity                  |      1.000000 |           1.000000 |                 1.000000 |
| constant-luminance-change |      0.801893 |           1.000000 |                 0.801893 |
| contrast-reversal         |     -0.996406 |           1.000000 |                -0.996270 |

<!-- REFERENCE_CONFORMANCE:END -->

고정한 BlazeDiff 2.0.0에서 기본 CoV 풀링은 국소 점수의 산술 평균이 아니라 흩어진 정도를 나타냅니다. 따라서 동일하지 않은 이 입력들에 대해 1을 반환할 수 있습니다. 같은 공개 희소 API를 `{ hitchhikers: { covPooling: false } }`로 설정하면 평균 풀링 동작으로 돌아오며, 남은 작은 차이는 가중치, 스트라이드, 정밀도에서 옵니다. 모든 결과를 참조와 동등한 SSIM 점수라고 부르거나 라이브러리 전체가 틀렸다고 선언하지 말고, 풀링 계약을 구분해야 하는 구체적인 이유입니다.

회귀 테스트는 2×2와 11×11 윈도우에서 맵의 모든 위치마다 체커보드의 정확한 음수 결과도 해석적으로 확인합니다. 점수를 잘라 내거나 사람 평가 레이블을 지어내지 않습니다. [모든 해석적 프로브](benchmarks/analytical-conformance-node24.json).

## 사람 평가와의 상관은 별개의 질문입니다

<!-- REFERENCE_OPINION:START -->

Gaussian 프로필은 발표된 두 순위 상관 결과를, 그 바탕이 되는 전체 정밀도 계수까지 포함해 재현합니다.

| 프로필           | LIVE Spearman | LIVE Kendall tau-b | IVC Spearman | IVC Kendall tau-b |
| ---------------- | ------------: | -----------------: | -----------: | ----------------: |
| 저자 발표값      |      0.947904 |           0.796291 |     0.901820 |          0.722305 |
| SSIM.js Gaussian |      0.947904 |           0.796291 |     0.901820 |          0.722305 |
| SSIM.js Weber    |      0.946737 |           0.794720 |     0.848942 |          0.660770 |

[다른 라이브러리의 상관을 포함한 전체 분석](benchmarks/author-opinion.json).

<!-- REFERENCE_OPINION:END -->

LIVE DMOS는 부호를 뒤집어 값이 클수록 품질이 좋다는 뜻이 되게 합니다. IVC MOS는 원래 그 방향입니다. Spearman과 Kendall tau-b는 순위의 일치도를 측정합니다. 로지스틱 변환을 적합하지 않으며, 새로운 주관 평가 실험도 없고, 비슷한 두 상관 중 하나가 더 낫다는 유의성 주장도 하지 않습니다. 어떤 변형은 저자들의 수치 알고리즘과 다르면서도 사람 평가와 높은 상관을 보일 수 있습니다.

## 정확도와 속도는 별개의 주장입니다

정확도는 위에서 LIVE와 IVC로 측정합니다. 속도는 별도의 이미지 쌍으로 다른 JavaScript SSIM 라이브러리와 비교해 측정합니다. [다른 SSIM 라이브러리와 비교한 속도](Comparison.md)를 참고하세요.

근거 있는 주장은 참조, 입력, 설정, 허용 오차, 시험한 라이브러리, 작업 부하를 밝힙니다. Weber의 균일하고 양자화된 모멘트는 명시적인 대안이며, 논문의 Gaussian 구성을 대신하지 않습니다. [알고리즘 선택](Algorithms.md)을 참고하세요.

## 재현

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

테스트와 검증은 Python 없이 커밋된 저자 점수 JSON을 읽습니다. 선택 사항인 `scripts/export-reference.py --output /tmp/author-scores.json`은 수정하지 않은 MAT 값을 추출하고, 소스 해시와 XLS 순서를 검증하며, 암묵적으로 픽스처를 쓰지 않습니다. 전체 검증 명령은 저자 점수와의 최대 오차를 1e-10 이하로 강제합니다. 보고서는 번들이 바뀌면 생성을 거부합니다.

보고서 생성 과정은 집계 오차를 독립적으로 다시 계산하고, 소스 스크립트, 의존성 잠금 파일, 주관 평가 분석 스크립트와 요구 사항, 표준 프로필 설정이 바뀌면 거부합니다. 발표하는 주장은 보고서에 선언된 요약 필드에만 의존할 수 없습니다.
