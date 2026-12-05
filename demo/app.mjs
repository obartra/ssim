import { loadImage } from './ssim/browser.mjs'
const $ = (id) => document.getElementById(id)
const build = await fetch('./build.json').then((r) => r.json())
let images = [],
  decodeTimes = [],
  worker,
  report,
  generation = 0
function status(message, error = false) {
  $('status').textContent = message
  $('status').classList.toggle('error', error)
}
function clearResults() {
  $('results').hidden = true
  $('bench').hidden = true
  report = undefined
}
function cancel() {
  worker?.terminate()
  worker = undefined
  $('cancel').hidden = true
  $('run').disabled = images.length !== 2 || images.some((i) => !i)
  $('benchmark').disabled = $('run').disabled
  if (images.length === 2 && images.every(Boolean))
    status(
      'Ready. Images are decoded; timing starts only when comparison begins.'
    )
}
function draw(id, image) {
  const canvas = $(id)
  canvas.width = image.width
  canvas.height = image.height
  canvas
    .getContext('2d')
    .putImageData(
      new ImageData(
        new Uint8ClampedArray(image.data),
        image.width,
        image.height
      ),
      0,
      0
    )
}
async function read(source, index, name, token) {
  const start = performance.now(),
    image = await loadImage(source)
  if (token !== generation) return
  if (image.width * image.height > 8_000_000)
    throw new Error('This demo accepts up to 8 million pixels per image.')
  images[index] = image
  decodeTimes[index] = performance.now() - start
  draw(index === 0 ? 'first' : 'second', image)
  $(index === 0 ? 'first-info' : 'second-info').textContent =
    `${name} · ${image.width} × ${image.height}`
}
async function samples() {
  cancel()
  clearResults()
  images = []
  const token = ++generation
  $('run').disabled = true
  $('benchmark').disabled = true
  status('Decoding Einstein samples…')
  try {
    await Promise.all([
      read('./samples/Q1.gif', 0, 'Einstein reference', token),
      read('./samples/' + $('preset').value, 1, 'Einstein comparison', token),
    ])
    if (token === generation) {
      cancel()
      if (!$('run').disabled) compare()
    }
  } catch (error) {
    if (token === generation) status(error.message, true)
  }
}
for (const [id, index] of [
  ['first-file', 0],
  ['second-file', 1],
])
  $(id).addEventListener('change', async (event) => {
    const file = event.target.files[0]
    if (!file) return
    cancel()
    clearResults()
    const token = ++generation
    images[index] = undefined
    $('run').disabled = true
    $('benchmark').disabled = true
    status('Decoding ' + file.name + '…')
    try {
      await read(file, index, file.name, token)
      if (token === generation) {
        cancel()
        if (!$('run').disabled) compare()
      }
    } catch (error) {
      if (token === generation)
        status('Could not load image: ' + error.message, true)
    }
  })
$('preset').addEventListener('change', samples)
$('reset').addEventListener('click', samples)
$('cancel').addEventListener('click', () => {
  cancel()
  status('Benchmark cancelled. Images remain available.')
})
$('profile').addEventListener('change', () => {
  cancel()
  clearResults()
  if (!$('run').disabled) compare()
})
function compare(mode = 'compare') {
  cancel()
  clearResults()
  const [a, b] = images
  if (a.width !== b.width || a.height !== b.height) {
    status(
      'Images must have matching dimensions. This demo does not resize or crop them.',
      true
    )
    return
  }
  if (Math.min(a.width, a.height) < 11) {
    status('Use images at least 11 × 11 pixels for this benchmark.', true)
    return
  }
  $('run').disabled = true
  $('benchmark').disabled = true
  $('cancel').hidden = false
  status('Starting worker…')
  worker = new Worker('./benchmark-worker.mjs', { type: 'module' })
  worker.onerror = (event) => {
    cancel()
    status('Benchmark failed: ' + event.message, true)
  }
  worker.onmessage = ({ data }) => {
    if (data.progress) {
      status(data.progress)
      return
    }
    cancel()
    if (data.error) {
      status(data.error, true)
      return
    }
    report = data.report ? { ...data.report, decodeMs: decodeTimes } : undefined
    const result = data.result
    $('score').textContent = result.mssim.toFixed(6)
    $('geometry').textContent =
      `${result.ssim_map.width} × ${result.ssim_map.height} local windows · ${$('profile').selectedOptions[0].textContent}`
    const map = result.ssim_map,
      pixels = new Uint8ClampedArray(map.data.length * 4)
    for (let i = 0; i < map.data.length; i++) {
      const value = Math.round(Math.max(0, Math.min(1, map.data[i])) * 255)
      pixels.set([value, value, value, 255], i * 4)
    }
    draw('map', { width: map.width, height: map.height, data: pixels })
    if (report) {
      $('timings').replaceChildren()
      const max = Math.max(...report.rows.map((r) => r.medianMs))
      for (const row of report.rows) {
        const tr = document.createElement('tr')
        tr.classList.toggle('selected', row.id === $('profile').value)
        for (const value of [row.label, row.contract, row.score.toFixed(6)]) {
          const cell = document.createElement('td')
          cell.textContent = value
          tr.append(cell)
        }
        const cell = document.createElement('td'),
          bar = document.createElement('span')
        bar.className = 'bar'
        bar.style.width = `${Math.max(2, (60 * row.medianMs) / max)}px`
        cell.append(bar, `${row.medianMs.toFixed(3)} ms`)
        tr.append(cell)
        $('timings').append(tr)
      }
      $('decode').textContent =
        `Decode / pixel extraction: ${decodeTimes.map((t) => t.toFixed(1) + ' ms').join(' + ')} (excluded). Each median uses 27 samples over three rounds. Import and display costs excluded.`
    }
    $('results').hidden = false
    $('bench').hidden = !report
    status(
      report
        ? 'Benchmark complete. Download includes raw samples and input hashes.'
        : 'Comparison complete. Darker map regions have less similar structure.'
    )
  }
  worker.postMessage({ a, b, profile: $('profile').value, build, mode })
}
$('run').addEventListener('click', () => compare())
$('benchmark').addEventListener('click', () => compare('benchmark'))
$('download').addEventListener('click', () => {
  if (!report) return
  const url = URL.createObjectURL(
      new Blob([JSON.stringify(report, null, 2) + '\n'], {
        type: 'application/json',
      })
    ),
    link = document.createElement('a')
  link.href = url
  link.download = 'ssim-browser-benchmark.json'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
})
await samples()
