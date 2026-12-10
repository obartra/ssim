<!-- i18n source=e7a958bb10ff -->

# SSIM.js를 검증하는 방법

모든 릴리스는 같은 관문을 통과합니다. 아래 각 항목은 무엇과 비교하는지, 어떻게 실행하는지를 밝힙니다.

## 발표된 점수

`npm run validate:reference`는 SSIM 저자들이 결과를 발표한 모든 이미지 쌍, 즉 LIVE 레코드 982개와 IVC 이미지 185장에 점수를 매깁니다. Gaussian 점수 1,167개는 모두 발표된 값과 10<sup>−10</sup> 이내로 일치해야 합니다. 측정된 최댓값은 8.17 × 10<sup>−14</sup>입니다. 이미지를 디코딩하기 전에 소스 파일 해시와 평가 순서를 확인합니다. 방법과 원시 보고서는 [참조 구현 충실도](Reference-fidelity.md)에 있습니다.

## 독립적인 수식

단위 테스트는 라이브러리를 사용하지 않고 기댓값을 도출합니다.

- 상수 이미지는 휘도 항이 닫힌 형식으로 정해집니다. 작은 윈도우, 그리고 넓은 합이 오버플로될 위험이 있는 181, 182, 256픽셀 윈도우에서 확인합니다.
- 대비를 뒤집은 체커보드는 손으로 도출할 수 있는 음수 점수를 가집니다. 짝수와 홀수 Gaussian 윈도우에서 맵의 모든 위치마다 확인합니다.
- 소수 입력과 직사각형 이미지에서 모든 윈도우의 국소 모멘트를 직접 다시 계산해, 분리 가능 구현 및 롤링 구현과 비교합니다.
- 압축된 그레이스케일 변환은 RGB 색 16,777,216개 전부에 대해 확인합니다.

`npm test`는 테스트 89개를 실행합니다. `npm run test:coverage`는 빌드된 파일에서 V8로 측정한 코어의 줄, 분기, 함수 커버리지가 100%이기를 요구합니다.

## Weber 회귀 코퍼스

`npm run validate:corpus`는 인덱스된 이미지 쌍에서 Weber 점수와 전체 맵을 고정된 참조 빌드와 10<sup>−12</sup> 이내로 비교합니다. CI는 층화 추출한 269쌍을 실행합니다. 릴리스 워크플로는 `--all-live`를 추가해 1,201쌍 전부를 실행합니다. LIVE 982쌍, IVC 195쌍, 화면비 24쌍이며, 맵 값은 모두 190,615,194개입니다. 측정된 최대 차이는 맵 값에서 2.2 × 10<sup>−16</sup>, 평균 점수에서 1.8 × 10<sup>−14</sup>입니다. 실행 중에 컴파일된 번들이 바뀌면 이 명령은 보고서를 쓰지 않습니다.

## 브라우저

`npm run test:browser`는 Playwright로 Chromium, Firefox, WebKit에서 ESM 빌드와 스크립트 빌드를 실행합니다. 점수와 전체 맵은 엔진 사이에서 10<sup>−12</sup> 이내로 일치해야 합니다. 같은 실행에서 가이드의 브라우저, 워커, 로더 예제도 적힌 그대로 실행합니다. WebKit은 Safari의 엔진이지 Safari 자체가 아닙니다. `npm run test:safari`는 macOS에서 Safari를 구동하며, CI도 macOS에서 이를 실행합니다.

## 배포된 패키지

`npm run test:package`는 라이브러리를 패킹하고, 그 tarball을 빈 프로젝트에 설치한 뒤 ESM, CommonJS, 번들러를 통해 각각 가져옵니다. README의 빠른 시작도 적힌 그대로 실행합니다. CI는 이 과정을 Node 22, 24, 26과 Windows, macOS에서 반복합니다.

## 보고서

문서에 수치를 쓰는 스크립트는 먼저 원시 샘플에서 모든 중앙값과 집계를 다시 계산하고, 실행 이후 번들, 입력, 하니스가 바뀌었으면 중단합니다. 테스트는 기록된 보고서를 일부러 변조합니다. 샘플을 빼고, 해시를 바꾸고, 허용 오차를 느슨하게 한 뒤, 변조된 보고서가 각각 거부되는지 확인합니다.

## 사이트

`npm run test:site`는 모든 페이지를 빌드하고 각 로컬 링크, 앵커, 애셋을 확인한 뒤, 브라우저에서 플레이그라운드, 탐색기, 정확도 표, 속도 비교를 구동합니다.
`npm run test:demo`는 빌드된 번들에서 벤치마크 워커를 실행합니다.

## 전체 실행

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
