# Loading images in Node and browsers

SSIM.js compares decoded RGBA pixels. Image decoding stays in your application.
These examples do not resize images. Sharp normalizes EXIF orientation; Canvas
uses the browser-decoded natural geometry. SSIM's own optional comparison scaling
is separate from image loading. The core accepts decoded RGBA; the optional browser
entry adds convenient loading without any runtime dependencies.

## Browser convenience API

```js
import { compareImages, loadImage } from 'ssim.js/browser'

const result = await compareImages('/first.png', '/second.png')
console.log(result.mssim)

// Decode once for repeated calls, benchmarks or worker messages.
const pixels = await loadImage(fileInput.files[0])
```

`loadImage` accepts URLs, File/Blob objects and HTMLImageElements, preserves natural
dimensions and releases temporary object URLs even when decoding fails. Image
loading, Canvas extraction and CORS policy remain browser operations. For benchmark
measurements, load both images first, then time only calls to the core `ssim` API.
The [interactive demo](../demo/README.md) follows this protocol in a worker.

## Node.js

Install a decoder separately:

```sh
npm install ssim.js sharp
```

Save as `compare.mjs`, then run `node compare.mjs first.png second.png`:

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

This example compares RGB channels and ignores alpha, as the core algorithm does.
For rendered transparency comparisons, add `.flatten({ background: '#ffffff' })`
before `.ensureAlpha()` for both inputs. Normalize dimensions explicitly if needed;
resizing changes the comparison and should be part of your chosen test policy.

## Browsers

With a bundler, use `import { ssim } from 'ssim.js'`. For a native browser module,
serve the built `dist/index.mjs` at `/vendor/ssim/index.mjs`, then use
the explicit URL import below. Do not import a bare npm package name in a browser
without a bundler or import map. Serve these files from the same site as your application.

```js
// wiki-example: browser-module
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

Cross-origin image servers must allow CORS, or canvas pixel reads will fail. Loading
and decoding are asynchronous; comparison is synchronous. For large images, run
comparison in a worker to keep the UI responsive. Decoder and color-management
differences can change pixels across environments, so share decoded fixtures when
checking exact numerical equivalence.

For a plain script instead, serve the built `dist/ssim.web.js` locally. Its global
is an object containing the function, rather than the named import above:

```html
<script src="/vendor/ssim/ssim.web.js"></script>
<script>
  const compare = window.ssim.ssim
  // first and second must already be decoded RGBA objects.
  // compare(first, second, { ssim: 'gaussian' })
</script>
```

## Browser worker

Save the following as `/compare-worker.mjs`, with the same served bundle:

```js
// wiki-example: worker
import { ssim } from '/vendor/ssim/index.mjs'

self.onmessage = ({ data }) => {
  try {
    self.postMessage({ result: ssim(data.image1, data.image2, data.options) })
  } catch (error) {
    self.postMessage({ error: { name: error.name, message: error.message } })
  }
}
```

After loading `first` and `second` with `readPixels` above, run one comparison:

```js
// wiki-example: worker-client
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

This example deliberately uses structured cloning without a transfer list, so the
caller's pixel buffers remain usable. Transferring an ArrayBuffer detaches it from
the sender; add that optimization only when your application owns the buffers and
can give them up. Worker setup, cloning and decoding have costs that are separate
from the library's warm comparison timings.
