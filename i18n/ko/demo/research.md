<!-- i18n source=54a4358c3bf7 SPEED_SUMMARY=bdf437779ea5 -->

# 논문에 가깝게.<br>데이터로 확인합니다.

SSIM.js는 원저자들의 Gaussian SSIM 결과를 재현합니다. 이는 검증할 수 있는 수치상의 주장이며, 이 페이지에서 그 주장을 검증합니다. SSIM이 사람의 판단과 얼마나 일치하는지는 별개의 문제이며, 여기서는 공개된 데이터셋으로 확인합니다.

<div class="metric-grid">
<div><strong>1,167</strong><span>재현한 공개 점수</span></div>
<div><strong>8.17 × 10<sup>−14</sup></strong><span>최대 절대 점수 오차</span></div>
<div><strong>964</strong><span>사람의 평가가 있는 왜곡 이미지</span></div>
</div>

## 같은 답을 냅니까?

비교에는 SSIM.js가 만든 값이 아니라 저자들이 공개한 LIVE 및 IVC 점수를 사용합니다. 1,167개 비교가 모두 통과하며, 평균 절대 오차는 **6.08 × 10<sup>−15</sup>**입니다. 이는 부동소수점 정밀도 수준의 일치이며, 비트 단위로 같다는 보장은 아닙니다.

![저자들이 공개한 점수와 SSIM.js 점수를 비교한 그래프. 점들이 항등선을 따라 놓입니다](research-plots/fidelity.svg)

<details>
<summary>무엇을 맞춰야 했습니까?</summary>

기본 설정은 11×11 Gaussian 윈도우(sigma 1.5), 모집단 모멘트, 저자들의 상수, 유효 윈도우 평균, MATLAB 호환 휘도 반올림, 자동 스케일 선택을 사용합니다.

SSIM 공식만 맞춰서는 충분하지 않습니다. 짝수 윈도우 크기의 커널 정렬과 그레이스케일 반올림도 저자들의 코드를 따라야 하며, 그렇지 않으면 점수가 공개된 값에서 벗어납니다. 분리 가능 필터링은 Gaussian 탭을 모두 유지하면서 계산량을 줄입니다. 국소 점수는 독립적인 중심 모멘트 테스트로 확인합니다.

[충실도 조사 전체 읽기](docs/Reference-fidelity.md).

</details>

## 사람이 보는 것과 일치합니까?

이 두 데이터셋에서 SSIM.js는 사람의 품질 평가에 대한 저자들의 순위 상관계수를 재현합니다. 상관계수가 높을수록 이미지 품질의 순서를 매기는 방식이 더 많이 일치한다는 뜻입니다. 올바른 예측의 백분율은 아닙니다.

| 데이터셋 | 왜곡 이미지 | 저자들의 Spearman | SSIM.js Spearman | 저자들 / SSIM.js Kendall tau-b |
| -------- | ----------: | ----------------: | ---------------: | -----------------------------: |
| LIVE     |         779 |          0.947904 |         0.947904 |                       0.796291 |
| IVC      |         185 |          0.901820 |         0.901820 |                       0.722305 |

![LIVE와 IVC에서 SSIM과 사람의 품질 평가를 비교한 그래프. 점 하나가 왜곡 이미지 하나입니다](research-plots/opinion.svg)

LIVE의 차이 의견 점수는 부호를 뒤집어 값이 높을수록 품질이 좋도록 맞췄습니다. IVC의 평균 의견 점수는 이미 그 방향입니다. 상관 분석에서는 LIVE의 원본 이미지 기록 203개를 제외합니다.

<details>
<summary>이 결과가 입증하는 것과 입증하지 않는 것</summary>

이 결과는 기존 데이터에 대한 기술적 결과이며, 새로운 주관 평가 실험이나 SSIM이 모든 사람의 선호를 예측한다는 주장이 아닙니다. 이 분석은 피팅한 로지스틱 변환을 적용하지 않으며, 방법 간의 작은 차이에 대해 유의성을 주장하지 않습니다. 스크린샷 결함, 정확한 색상 변화, 작은 수정은 따로 평가해야 합니다.

[상관 분석 전체](docs/Reference-fidelity.md#human-rating-correlation-is-a-separate-question) · [원시 계수와 프로토콜](docs/benchmarks/author-opinion.json) · [용도별 연구](docs/Applications.md)

</details>

## Weber는 무엇을 포기합니까?

Weber는 대안 알고리즘으로, 롤링 합으로 계산하는 균일 윈도우를 사용합니다. 같은 1,167개 쌍에서 Weber는 Gaussian 시간의 35%가 걸립니다(호출당 중앙값 13.0 ms 대비 4.7 ms). 점수는 공개된 값과 평균 0.024, 최대 0.154 차이가 납니다. 이미지 품질 순위는 LIVE에서 Gaussian과 0.002 이내로 같고, IVC에서는 뒤처집니다.

| 데이터셋 | 왜곡 이미지 | Gaussian Spearman | Weber Spearman | Gaussian Kendall tau-b | Weber Kendall tau-b |
| -------- | ----------: | ----------------: | -------------: | ---------------------: | ------------------: |
| LIVE     |         779 |             0.948 |          0.947 |                  0.796 |               0.795 |
| IVC      |         185 |             0.902 |          0.849 |                  0.722 |               0.661 |

LIVE의 왜곡 유형별 결과(Spearman):

| 왜곡          | 이미지 | Gaussian | Weber |
| ------------- | -----: | -------: | ----: |
| JPEG 2000     |    169 |    0.961 | 0.960 |
| JPEG          |    175 |    0.976 | 0.976 |
| 백색 노이즈   |    145 |    0.969 | 0.960 |
| Gaussian 블러 |    145 |    0.952 | 0.956 |
| 빠른 페이딩   |    145 |    0.956 | 0.954 |

시간은 디코딩된 픽셀에 대해 점수만 구하는 호출의 중앙값이며, 2.30 GHz Intel Xeon에서 Node 22.23으로 측정했습니다. 절대 시간은 기기와 이미지 크기에 따라 달라집니다.

[알고리즘 선택](docs/Algorithms.md) · [원시 보고서](docs/benchmarks/algorithm-choice.json)

## 골든 점수 하나만으로 끝내지 않습니다

| 검사                      | 보호하는 대상                                                     |
| ------------------------- | ----------------------------------------------------------------- |
| 공개된 참조 점수          | 디코딩, 휘도, 스케일, SSIM으로 이어지는 전체 파이프라인.          |
| 독립적인 국소 윈도우 계산 | Gaussian 가중치, 소수 입력, 홀수/짝수 윈도우, 모든 맵 위치.       |
| 해석적 경계 사례          | 항등성, 음수 점수, 안정화 상수가 0일 때의 동작.                   |
| 1,201쌍 Weber 코퍼스      | 1억 9천만 개가 넘는 국소 맵 값을 고정된 참조 결과와 대조.         |
| 패키지 및 브라우저 검사   | ESM, CommonJS, 타입 선언, Chromium, Firefox, WebKit, 실제 Safari. |

이 릴리스는 89개 테스트를 통과하며, 코어의 라인, 분기, 함수 커버리지는 100%입니다. 여기에 전체 코퍼스 검사와 참조 검사가 더해집니다. 커버리지는 안전장치 하나일 뿐이며, 정확성을 증명하지는 않습니다.

[SSIM.js를 검증하는 방법](docs/Validation.md) · [현재 CI](https://github.com/obartra/ssim/actions)

## 얼마나 빠릅니까?

코어는 **gzip 기준 3.92 KiB**이며, 런타임 의존성이 없습니다. 속도는 이미지 크기, 알고리즘, 기기에 따라 달라집니다.

<!-- SPEED_SUMMARY:START -->

Gaussian은 널리 쓰이는 JavaScript Gaussian SSIM 가운데 다음으로 빠른 것보다 2.3~5.1배 빠릅니다. 1920×1080 스크린샷 및 1024×768 사진에서 Weber는 종류와 관계없이 다음으로 빠른 라이브러리보다 2.3~3.7배 빠릅니다. 단, 256×256 썸네일에서는 image-ssim 쪽이 1.03 ms 대비 0.94 ms로 더 빠릅니다. Weber는 ssim.js 3.5.0보다 13~30배 빠르고 같은 점수를 반환합니다.

<!-- SPEED_SUMMARY:END -->

[속도 비교](./#speed-section)에서는 이미지 쌍 3개에 대한 모든 라이브러리의 결과를 그래프로 보여 주고, 같은 실행을 브라우저에서 반복합니다. 측정 대상은 디코딩된 이미지에 대해 워밍업을 마친 뒤 점수 하나를 반환하는 호출입니다. 라이브러리마다 이미지를 준비하는 방식이 다르므로, 시간이 짧다고 해서 두 점수를 서로 바꿔 쓸 수 있는 것은 아닙니다.

[방법, 버전, 원시 수치](docs/Comparison.md)

## 근거 재현하기

```sh
npm ci
npm run build
npm run validate:reference -- --output /tmp/author-reference.json
npm run validate:corpus -- --all-live --output /tmp/ssim-corpus.json
```

참조 보고서에는 입력, 소스, 빌드의 해시와 옵션, 이미지별 점수가 기록됩니다. 저자 점수와의 최대 오차는 `1e-10` 이하로 강제합니다. 사람의 평가 분석에는 공개된 의견 데이터를 사용하며, 순서를 확인하고 동점을 고려한 순위를 씁니다.

[참조 소스와 재현 방법](docs/Reference-fidelity.md#reproduce) · [원시 점수 보고서](docs/benchmarks/author-reference-node24.json) · [벤치마크 방법](docs/Comparison.md)

[Wang 외, _Image Quality Assessment: From Error Visibility to Structural Similarity_ (2004)](https://ece.uwaterloo.ca/~z70wang/research/ssim/)를 바탕으로 합니다. 데이터셋, 알고리즘, 서드파티에 대한 감사의 글은 [저장소 라이선스](https://github.com/obartra/ssim/tree/master/LICENSES)에 있습니다.
