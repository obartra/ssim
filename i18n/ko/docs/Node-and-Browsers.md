<!-- i18n source=812a95a7b513 -->

# Node와 브라우저에서 이미지 불러오기

SSIM.js는 디코딩된 RGBA 픽셀을 비교합니다. 이미지 디코딩은 애플리케이션에서 처리합니다.
이 예시들은 이미지 크기를 바꾸지 않습니다. Sharp는 EXIF 방향을 정규화하고, Canvas는
브라우저가 디코딩한 원래 크기를 사용합니다. SSIM 자체의 선택적인 비교용 스케일링은
이미지 불러오기와 별개입니다. 코어는 디코딩된 RGBA를 받습니다. 선택 사항인 브라우저
엔트리는 런타임 의존성 없이 이미지 불러오기 기능을 더합니다.

## 브라우저 편의 API

```js
import { compareImages, loadImage } from 'ssim.js/browser'

const result = await compareImages('/first.png', '/second.png')
console.log(result.mssim)

// Decode once for repeated calls, benchmarks or worker messages.
const pixels = await loadImage(fileInput.files[0])
```

`loadImage`는 URL, File/Blob 객체, HTMLImageElement를 받고, 원래 크기를 유지하며,
디코딩에 실패해도 임시 객체 URL을 해제합니다. 이미지 불러오기, Canvas 추출, CORS 정책은
브라우저가 처리합니다. 벤치마크를 측정할 때는 두 이미지를 먼저 불러온 다음, 코어 `ssim` API
호출만 시간을 재세요. [플레이그라운드](../demo/README.md)는 워커에서 이 절차를 따릅니다.

## Node.js

디코더를 따로 설치하세요.

```sh
npm install ssim.js sharp
```

`compare.mjs`로 저장한 다음 `node compare.mjs first.png second.png`를 실행하세요.

```js
import sharp from 'sharp'
import { ssim } from 'ssim.js'

async function readPixels(file) {
  const { data, info } = await sharp(file)
    .rotate()
    .toColourspace('srgb')
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })
  return { width: info.width, height: info.height, data }
}

const files = process.argv.slice(2)
if (files.length !== 2)
  throw new Error('Usage: node compare.mjs before.png after.png')

const [before, after] = await Promise.all(files.map(readPixels))
console.log(ssim(before, after).mssim)
```

이 예시는 코어 알고리즘처럼 RGB 채널을 비교하고 알파는 무시합니다.
렌더링된 투명도를 비교하려면 두 입력 모두 `.ensureAlpha()` 앞에
`.flatten({ background: '#ffffff' })`를 추가하세요. 필요하면 크기를 직접 맞추세요.
크기 조정은 비교 결과를 바꾸므로, 미리 정한 테스트 정책에 포함해야 합니다.

## 브라우저

번들러를 쓴다면 `import { ssim } from 'ssim.js'`를 사용하세요. 네이티브 브라우저 모듈로 쓰려면
빌드된 `dist/index.mjs`를 `/vendor/ssim/index.mjs`에서 제공한 다음, 아래처럼
명시적인 URL로 임포트하세요. 번들러나 임포트 맵 없이 브라우저에서 npm 패키지 이름만으로
임포트하지 마세요. 이 파일들은 애플리케이션과 같은 사이트에서 제공하세요.

```js
// example: browser-module
import { ssim } from '/vendor/ssim/index.mjs'

async function readPixels(url) {
  const image = new Image()
  image.crossOrigin = 'anonymous'
  image.src = url
  await image.decode()
  const canvas = document.createElement('canvas')
  canvas.width = image.naturalWidth
  canvas.height = image.naturalHeight
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Canvas 2D is unavailable')
  context.drawImage(image, 0, 0)
  return context.getImageData(0, 0, canvas.width, canvas.height)
}

const [first, second] = await Promise.all([
  readPixels('/first.png'),
  readPixels('/second.png'),
])
console.log(ssim(first, second, { ssim: 'gaussian' }).mssim)
```

다른 출처의 이미지 서버는 CORS를 허용해야 합니다. 그렇지 않으면 캔버스에서 픽셀을 읽을 수
없습니다. 불러오기와 디코딩은 비동기로, 비교는 동기로 실행됩니다. 큰 이미지는 워커에서 비교해
UI의 응답성을 유지하세요. 디코더와 색상 관리의 차이 때문에 환경마다 픽셀이 달라질 수 있으므로,
수치가 정확히 같은지 확인할 때는 디코딩된 픽스처를 공유하세요.

일반 스크립트로 쓰려면 빌드된 `dist/ssim.web.js`를 로컬에서 제공하세요. 이 스크립트의 전역
변수는 위의 이름 있는 임포트가 아니라, 함수를 담은 객체입니다.

```html
<script src="/vendor/ssim/ssim.web.js"></script>
<script>
  const compare = window.ssim.ssim
  // first and second must already be decoded RGBA objects.
  // compare(first, second, { ssim: 'gaussian' })
</script>
```

## 브라우저 워커

다음 코드를 `/compare-worker.mjs`로 저장하고, 같은 번들을 제공하세요.

```js
// example: worker
import { ssim } from '/vendor/ssim/index.mjs'

self.onmessage = ({ data }) => {
  try {
    self.postMessage({ result: ssim(data.image1, data.image2, data.options) })
  } catch (error) {
    self.postMessage({ error: { name: error.name, message: error.message } })
  }
}
```

위의 `readPixels`로 `first`와 `second`를 불러온 다음, 비교를 한 번 실행하세요.

```js
// example: worker-client
const worker = new Worker('/compare-worker.mjs', { type: 'module' })
try {
  const result = await new Promise((resolve, reject) => {
    worker.addEventListener(
      'message',
      ({ data }) => {
        if (data.error) reject(new Error(data.error.message))
        else resolve(data.result)
      },
      { once: true }
    )
    worker.addEventListener('error', reject, { once: true })
    worker.postMessage({
      image1: first,
      image2: second,
      options: { ssim: 'gaussian' },
    })
  })
  console.log(result.mssim)
} finally {
  worker.terminate()
}
```

이 예시는 전송 목록 없이 구조화된 복제를 의도적으로 사용하므로, 호출한 쪽의 픽셀 버퍼를
계속 쓸 수 있습니다. ArrayBuffer를 전송하면 보낸 쪽에서는 그 버퍼가 분리됩니다. 애플리케이션이
버퍼를 소유하고 포기할 수 있을 때만 이 최적화를 추가하세요. 워커 설정, 복제, 디코딩에는
라이브러리의 워밍업된 비교 시간과 별개의 비용이 듭니다.
