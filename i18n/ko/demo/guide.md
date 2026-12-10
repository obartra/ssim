<!-- i18n source=29c8286bd5a8 -->

# 이미지 두 장으로 시작하세요.

SSIM.js는 정렬된 이미지의 구조를 비교합니다. 압축 품질을 측정하거나, 이미지 처리로 생긴 변화를 살펴보거나, 스크린샷 차이를 조사할 때 사용합니다.

<div class="callout">SSIM이 처음이라면 <a href="./#explorer">시각적 소개</a>를 먼저 보고, <a href="./playground.html">플레이그라운드</a>에서 샘플이나 직접 준비한 이미지로 해 보세요. 이미지는 브라우저 밖으로 나가지 않습니다.</div>

**이미 SSIM.js를 쓰고 있다면** [업그레이드 가이드](docs/Migration.md)부터 읽으세요. 변경 전후 예시와 릴리스별 단계가 있습니다.

## 설치하기

```sh
npm install ssim.js
```

Node 22.14 이상 또는 에버그린 브라우저가 필요합니다. 에버그린 브라우저는 Chrome, Edge, Firefox, Safari의 현재 안정 버전과 그 이전 안정 버전입니다. 빌드 대상은 ES2022이며, 이보다 오래된 브라우저는 테스트하지 않습니다. 런타임 의존성은 없습니다. ESM, CommonJS, TypeScript 선언이 포함되어 있습니다.

## 브라우저에서 사용하기

번들러를 쓴다면 이미지 URL이나 파일을 바로 비교할 수 있습니다.

```js
import { compareImages } from 'ssim.js/browser'

const result = await compareImages('/before.png', '/after.png')
console.log(result.mssim)
```

`compareImages`는 URL, `File`/`Blob` 객체, `HTMLImageElement`를 받습니다. 두 이미지는 크기가 같아야 합니다. 다른 출처의 URL에는 CORS 허용이 필요합니다.

<details>
<summary>번들러 없이 사용하기</summary>

패키지의 `dist` 디렉터리를 사이트와 함께 제공하세요.

```html
<script type="module">
  import { compareImages } from './dist/browser.mjs'
  const { mssim } = await compareImages('./before.png', './after.png')
  document.querySelector('#score').textContent = mssim
</script>
<p id="score"></p>
```

HTML을 로컬 파일로 열지 말고 HTTP 서버를 사용하세요.

</details>

## Node.js에서 사용하기

코어는 픽셀을 다룹니다. 파일을 열려면 `sharp` 같은 디코더를 따로 설치하세요.

```sh
npm install sharp
```

```js
import sharp from 'sharp'
import { ssim } from 'ssim.js'

async function pixels(file) {
  const { data, info } = await sharp(file)
    .rotate()
    .toColourspace('srgb')
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })
  return { width: info.width, height: info.height, data }
}

const [before, after] = await Promise.all([
  pixels('before.png'),
  pixels('after.png'),
])
console.log(ssim(before, after).mssim)
```

`compare.mjs`로 저장하고 `node compare.mjs`를 실행하세요. 이 코드는 방향을 정규화하지만, 이미지의 크기를 바꾸거나 자르거나 정렬하지는 않습니다.

<details>
<summary>이미 픽셀이 있습니까? 코어를 바로 사용하세요.</summary>

```js
import { ssim } from 'ssim.js'

const image = {
  width: 16,
  height: 16,
  data: new Uint8ClampedArray(16 * 16 * 4).fill(255),
}
console.log(ssim(image, image).mssim) // 1
```

정확히 `width * height * 4`바이트인 `{ width, height, data }`를 전달하세요. `Uint8Array`, `Uint8ClampedArray`, Node `Buffer`, 브라우저 `ImageData`를 지원합니다. 알파는 무시합니다. 투명도가 중요하다면 두 이미지를 같은 배경 위에 합성하세요.

CommonJS: `const { ssim } = require('ssim.js')`.

</details>

## 결과 읽기

| 필드          | 반환되는 값                                                                                    |
| ------------- | ---------------------------------------------------------------------------------------------- |
| `mssim`       | 평균 구조적 유사도. 값이 높을수록 더 비슷하며, 동일한 입력은 1입니다. 음수가 나올 수 있습니다. |
| `performance` | 비교에 걸린 시간(밀리초). 준비 과정은 포함하고 이미지 디코딩은 제외합니다.                     |
| `ssim_map`    | 유사도 맵. 국소 점수이며, `{ map: true }`를 요청할 때만 반환됩니다.                            |

점수는 **백분율이 아니며**, 보편적인 합격/불합격 임곗값도 아닙니다. 임곗값은 실제 애플리케이션의 예시로 보정하세요. 평균이 높아도 작은 수정이 가려질 수 있습니다. 그런 수정이 중요하다면 유사도 맵이나 픽셀 차이를 사용하세요.

## 국소적인 차이 찾기

```js
const { mssim, ssim_map } = ssim(before, after, { map: true })
// ssim_map: { width, height, data } — scores in row-major order
```

기본적으로 비교 전에 저자들의 자동 스케일 선택이 실행됩니다. 전체 해상도의 국소 윈도우를 원하면 `{ map: true, downsample: false }`를 사용하세요. 윈도우는 이미지 안에 들어가야 합니다. 완전한 윈도우만 점수를 매기므로 맵의 크기는 입력 크기와 다릅니다.

<details>
<summary>어떤 알고리즘을 골라야 합니까?</summary>

기본값인 Gaussian은 저자들의 수치를 냅니다. 저자들이 공개한 점수 1,167개를 8.17 × 10<sup>−14</sup> 이내로 재현합니다. 점수가 공개된 결과, 다른 도구, 논문의 임곗값과 일치해야 할 때 선택하세요.

Weber는 그 일치를 포기하는 대신 시간을 줄입니다. 같은 이미지 쌍에서 Gaussian 시간의 35%가 걸립니다. 점수는 공개된 값과 평균 0.024, 최대 0.154 차이가 나므로 임곗값을 그대로 옮겨 쓸 수 없습니다. 이미지 품질 순위는 LIVE 데이터셋에서 Gaussian과 비슷하고(Spearman 0.948 대비 0.947), IVC에서는 그보다 낮습니다(0.902 대비 0.849).

| 알고리즘   | 이런 경우에 선택                        | 선택 방법                       |
| ---------- | --------------------------------------- | ------------------------------- |
| `gaussian` | 점수가 공개된 결과와 일치해야 할 때     | `ssim(a, b)`                    |
| `weber`    | 일치보다 비교 1회당 시간이 더 중요할 때 | `ssim(a, b, { ssim: 'weber' })` |

전체 수치와 측정 방법은 [알고리즘](docs/Algorithms.md)을 참고하세요. `mssim`은 평균 SSIM을 뜻하며, 별개의 MS-SSIM 알고리즘이 아닙니다.

</details>

## 더 알아보기

- [API와 모든 옵션](docs/Usage.md)
- [브라우저 워커, 이미지 불러오기, TypeScript](docs/Node-and-Browsers.md)
- [업그레이드 가이드](docs/Migration.md)
- [실제 활용 사례와 실패 사례](docs/Applications.md)
- [자주 묻는 질문](docs/FAQ.md)
- [연구: 결과를 검증하는 방법](research.md)

v5 릴리스별 변경 사항은 [변경 이력](CHANGELOG.md)을 참고하세요.
