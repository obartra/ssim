import { loadImage } from './ssim/browser.mjs'
import { rampPalette, colorize } from './ramp.mjs'
const $ = (id) => document.getElementById(id)
const choice = (name) => document.querySelector(`input[name="${name}"]:checked`)
const build = await fetch('./build.json').then((r) => r.json())
// Every comparison here uses 11×11 windows; only complete windows are scored.
const WINDOW = 11
const probeHint = $('probe').textContent
let images = [],
  decodeTimes = [],
  worker,
  report,
  view,
  sample = choice('preset'),
  generation = 0
const palette = rampPalette()
function status(message, error = false) {
  $('status').textContent = message
  $('status').classList.toggle('error', error)
}
function clearResults() {
  $('results').hidden = true
  $('bench').hidden = true
  report = undefined
  view = undefined
  hideProbe()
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
/** Paint local scores as colors, inset so the map lines up with the images beside it. */
function drawMap(map, image) {
  const scale = Math.max(1, Math.round(image.width / (map.width + WINDOW - 1))),
    padX = Math.max(0, Math.round((image.width / scale - map.width) / 2)),
    padY = Math.max(0, Math.round((image.height / scale - map.height) / 2)),
    pixels = colorize(map.data, palette)
  const canvas = $('map')
  canvas.width = map.width + 2 * padX
  canvas.height = map.height + 2 * padY
  canvas
    .getContext('2d')
    .putImageData(new ImageData(pixels, map.width, map.height), padX, padY)
  view = { map, scale, padX, padY }
}
/** Where a canvas's pixels land inside its element (it is letterboxed with object-fit). */
function frame(canvas) {
  const box = canvas.getBoundingClientRect(),
    fit = Math.min(box.width / canvas.width, box.height / canvas.height),
    width = canvas.width * fit,
    height = canvas.height * fit
  return {
    left: box.left + (box.width - width) / 2,
    top: box.top + (box.height - height) / 2,
    width,
    height,
  }
}
function hideProbe() {
  $('playground').classList.remove('probing')
  $('probe').textContent = probeHint
}
/** Mirror the pointer across all three panes and read the local score beneath it. */
function probe(event) {
  const [image] = images,
    source = frame(event.currentTarget.querySelector('canvas')),
    u = (event.clientX - source.left) / source.width,
    v = (event.clientY - source.top) / source.height
  if (!image || !images[1] || u < 0 || u >= 1 || v < 0 || v >= 1) {
    hideProbe()
    return
  }
  const scale = view?.scale ?? 1
  for (const well of document.querySelectorAll('.well')) {
    const marker = well.querySelector('.probe'),
      target = frame(well.querySelector('canvas')),
      box = well.getBoundingClientRect(),
      size = Math.max(9, (WINDOW * scale * target.width) / image.width)
    marker.style.width = marker.style.height = `${size}px`
    marker.style.transform = `translate(${target.left - box.left + u * target.width - size / 2}px, ${target.top - box.top + v * target.height - size / 2}px)`
  }
  const x = Math.floor(u * image.width),
    y = Math.floor(v * image.height)
  let reading = 'no result yet'
  if (view) {
    const i = Math.floor(x / scale) - view.padX,
      j = Math.floor(y / scale) - view.padY,
      inside = i >= 0 && j >= 0 && i < view.map.width && j < view.map.height
    reading = inside
      ? `local SSIM ${view.map.data[j * view.map.width + i].toFixed(4)}`
      : 'edge, no full window'
  }
  $('probe').textContent = `x ${x}, y ${y}: ${reading}`
  $('playground').classList.add('probing')
}
async function read(source, index, name, token) {
  const start = performance.now(),
    image = await loadImage(source)
  if (token !== generation) return
  if (image.width * image.height > 8_000_000)
    throw new Error(
      'Load an image of 8 million pixels or fewer. The playground does not resize.'
    )
  images[index] = image
  decodeTimes[index] = performance.now() - start
  draw(index === 0 ? 'first' : 'second', image)
  $(index === 0 ? 'first-info' : 'second-info').textContent =
    `${name}, ${image.width}×${image.height}`
}
async function samples() {
  cancel()
  clearResults()
  images = []
  sample = choice('preset') ?? sample
  sample.checked = true
  const token = ++generation
  $('run').disabled = true
  $('benchmark').disabled = true
  status('Decoding Einstein samples…')
  try {
    await Promise.all([
      read('./samples/Q1.gif', 0, 'Einstein reference', token),
      read('./samples/' + sample.value, 1, 'Einstein comparison', token),
    ])
    if (token === generation) {
      cancel()
      if (!$('run').disabled) compare()
    }
  } catch (error) {
    if (token === generation) status(error.message, true)
  }
}
async function loadFile(index, file) {
  cancel()
  clearResults()
  // The pair is no longer a sample; "Reset samples" brings the last one back.
  sample.checked = false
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
}
for (const [id, index] of [
  ['first-file', 0],
  ['second-file', 1],
])
  $(id).addEventListener('change', (event) => {
    const file = event.target.files[0]
    if (file) loadFile(index, file)
  })
// A file dropped outside a pane would otherwise replace the page.
for (const type of ['dragover', 'drop'])
  addEventListener(type, (event) => event.preventDefault())
for (const pane of document.querySelectorAll('[data-drop]')) {
  pane.addEventListener('dragover', () => pane.classList.add('dragover'))
  pane.addEventListener('dragleave', (event) => {
    if (!pane.contains(event.relatedTarget)) pane.classList.remove('dragover')
  })
  pane.addEventListener('drop', (event) => {
    pane.classList.remove('dragover')
    const file = event.dataTransfer.files[0]
    if (file) loadFile(Number(pane.dataset.drop), file)
  })
}
for (const well of document.querySelectorAll('.well')) {
  well.addEventListener('pointermove', probe)
  well.addEventListener('pointerdown', probe)
  well.addEventListener('pointerleave', hideProbe)
}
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
      'Load two images with the same dimensions. The playground does not resize or crop.',
      true
    )
    return
  }
  if (Math.min(a.width, a.height) < WINDOW) {
    status(
      'Load images of at least 11×11 pixels. Smaller ones cannot hold one window.',
      true
    )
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
    const result = data.result,
      profile = choice('profile')
    $('score').textContent = result.mssim.toFixed(6)
    $('scale').style.setProperty(
      '--score',
      Math.max(0, Math.min(1, result.mssim))
    )
    $('geometry').textContent =
      `${result.ssim_map.width}×${result.ssim_map.height} local windows, ${profile.dataset.label}`
    drawMap(result.ssim_map, a)
    // The usage example below the playground mirrors the call that produced this result.
    $('code-options').textContent =
      profile.value === 'weber'
        ? "{ ssim: 'weber', downsample: false, map: true }"
        : '{ map: true }'
    $('code-score').textContent = String(result.mssim)
    $('code-map').textContent =
      `${result.ssim_map.width}×${result.ssim_map.height} local scores`
    if (report) {
      $('timings').replaceChildren()
      const max = Math.max(...report.rows.map((r) => r.medianMs))
      for (const row of report.rows) {
        const tr = document.createElement('tr')
        tr.classList.toggle('selected', row.id === profile.value)
        for (const value of [row.label, row.contract, row.score.toFixed(6)]) {
          const cell = document.createElement('td')
          cell.textContent = value
          tr.append(cell)
        }
        const cell = document.createElement('td'),
          bar = document.createElement('span')
        bar.className = 'bar'
        bar.style.setProperty('--share', row.medianMs / max)
        cell.append(bar, `${row.medianMs.toFixed(3)} ms`)
        tr.append(cell)
        $('timings').append(tr)
      }
      $('decode').textContent =
        `Decode and pixel extraction: ${decodeTimes.map((t) => t.toFixed(1) + ' ms').join(' + ')} (excluded). Each median uses 27 samples over 3 rounds. Import and display costs are excluded.`
    }
    $('results').hidden = false
    $('bench').hidden = !report
    status(
      report
        ? 'Benchmark complete. Download includes raw samples and input hashes.'
        : 'Comparison complete. Red marks where structure differs most.'
    )
  }
  worker.postMessage({ a, b, profile: choice('profile').value, build, mode })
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
$('copy-install').addEventListener('click', async ({ currentTarget }) => {
  const label = currentTarget.querySelector('span')
  try {
    await navigator.clipboard.writeText('npm install ssim.js')
    label.textContent = 'Copied'
    setTimeout(() => (label.textContent = 'Copy'), 1600)
  } catch {
    // Clipboard access can be refused; the command stays selectable.
  }
})
// Research stats: count the reproduced scores up while the error's zeros are written out one
// place at a time. The markup already holds the final values; this replays them once, when
// the block scrolls into view.
const stats = document.querySelector('.stats')
if (stats && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const count = stats.querySelector('[data-count]'),
    zeros = stats.querySelector('.zeros'),
    digits = stats.querySelector('.digits'),
    total = Number(count.dataset.count),
    places = zeros.textContent.length - 2,
    show = (progress) => {
      count.textContent = Math.round(
        total * (1 - (1 - progress) ** 3)
      ).toLocaleString('en-US')
      zeros.textContent = '0.' + '0'.repeat(Math.round(places * progress))
      digits.hidden = progress < 1
    }
  let armed = false
  new IntersectionObserver(
    (entries, observer) => {
      const visible = entries.at(-1).isIntersecting
      if (!armed) {
        // Already on screen when the script arrived: leave the final values alone.
        if (visible) observer.disconnect()
        else {
          armed = true
          show(0)
        }
      } else if (visible) {
        observer.disconnect()
        const start = performance.now()
        const frame = (now) => {
          const progress = Math.min(1, (now - start) / 1800)
          show(progress)
          if (progress < 1) requestAnimationFrame(frame)
        }
        requestAnimationFrame(frame)
      }
    },
    { threshold: 0.5 }
  ).observe(stats)
}
await samples()
