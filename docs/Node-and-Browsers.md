# Loading images in Node and browsers

SSIM.js compares decoded RGBA pixels. Image decoding stays in your application.
These examples use named imports and preserve image dimensions.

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

With a bundler, import `ssim` as above. Without a bundler, load a version-pinned
`dist/ssim.web.js` (plain script, not AMD/UMD) from your chosen CDN and call `ssim.ssim(first, second)`.

```js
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
console.log(ssim(first, second).mssim) // imported named function
```

Cross-origin image servers must allow CORS, or canvas pixel reads will fail. Loading
and decoding are asynchronous; comparison is synchronous. For large images, run
comparison in a worker to keep the UI responsive. Decoder and color-management
differences can change pixels across environments, so share decoded fixtures when
checking exact numerical equivalence.
