<!-- i18n source=550eca194319 -->

# 의존성

배포된 패키지에는 런타임 의존성이 없습니다. 이 페이지에 나오는 것은 모두 라이브러리를 빌드하고,
테스트하고, 측정하는 데 쓰입니다. 그중 어느 것도 npm tarball에 포함되지 않으며,
`npm run test:package`가 이를 확인합니다.

## 개발 도구

루트 패키지에는 개발 의존성이 14개 있습니다. TypeScript와 typescript-eslint,
ESLint, Prettier, esbuild, Playwright, Canvas, 사이트용 marked와 highlight.js, 그리고
회귀 검사용으로 고정한 SSIM.js 참조 빌드 2개입니다.

- Canvas는 저장소에 들어 있는 JPEG, GIF, BMP 픽스처를 디코딩합니다. 디코더를 하나로 유지하면
  기록된 모든 점수의 바탕이 되는 픽셀이 같게 유지됩니다.
- TypeScript는 6.0.3에 머뭅니다. typescript-eslint 8.74.0은 6.1 미만의 TypeScript를 지원합니다.
- `@types/node`는 Node 22 계열에 머물러, 타입 선언을 지원 대상 최소 런타임 기준으로 검사합니다.
  테스트는 Node 24와 26에서도 실행합니다.

2026-12-05에 `npm audit`은 루트 lockfile에서 알려진 취약점을 보고하지 않았습니다.

## 비교 대상 라이브러리

다른 라이브러리는 자체 lockfile이 있는 비공개 패키지에만 설치합니다.

| 폴더                      | 포함하는 것                                                        | 사용처                                      |
| ------------------------- | ------------------------------------------------------------------ | ------------------------------------------- |
| `benchmarks/libraries`    | 다른 SSIM 라이브러리, SSIM.js 3.5.0과 4.0.1                        | [속도 비교](Comparison.md)와 플레이그라운드 |
| `benchmarks/competitors`  | 기록된 정확도 및 시간 보고서에 쓰이는 SSIM 및 픽셀 비교 라이브러리 | [참조 구현 충실도](Reference-fidelity.md)   |
| `benchmarks/applications` | ODiff 4.5.0, Resemble.js 5.0.0, looks-same 10.0.1                  | [활용 사례 연구](Applications.md)           |

2026-12-05에 `npm audit`은 `benchmarks/libraries`에서 알려진 취약점을 보고하지 않았습니다.
나머지 두 폴더는 결과 옆에 감사 결과를 기록합니다.
[competitors](benchmarks/dependency-audit.json),
[applications](../benchmarks/applications/results/dependency-audit.json).

## 선택 사항인 Python 환경

버전을 고정한 Python 환경 두 개가 연구 스크립트를 지원합니다. 둘 다 라이브러리를 빌드하거나,
테스트하거나, 사용하는 데는 필요하지 않습니다.

- `generate/reference-requirements.txt`: NumPy, SciPy, xlrd. 저자들의 점수 파일을 내보내고
  사람의 평가와의 일치도를 분석하는 데 씁니다.
- `benchmarks/competitors/python-requirements.txt`: 교차 검증에 쓰는 독립적인 과학 계산용
  필터.

SSIM.js를 빌드하거나 사용하는 데 Rust, Go, WebAssembly 툴체인은 필요하지 않습니다.
