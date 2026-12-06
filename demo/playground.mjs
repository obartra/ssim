/** Playground: a reference image, a comparison made from it by one distortion at a chosen
 * pixel error (or loaded from a file), and SSIM between them. Settings live in the URL. */
import { loadImage } from './ssim/browser.mjs'
import { rampPalette, colorize } from './ramp.mjs'
import { t, number } from './i18n.mjs'
const $ = (id) => document.getElementById(id)
const choice = (name) => document.querySelector(`input[name="${name}"]:checked`)
// Paths resolve from this module, so translated pages in a subfolder find the same files.
const asset = (path) => new URL(path, import.meta.url).href
const build = await fetch(asset('./build.json')).then((r) => r.json())
// Every comparison here uses 11×11 windows; only complete windows are scored.
const WINDOW = 11
const STEP = 12
const SAMPLES = {
  portrait: { file: 'Q1.gif', label: 'Portrait' },
  parrots: { file: 'parrots.png', label: 'Parrots' },
  lighthouse: { file: 'lighthouse.png', label: 'Lighthouse' },
  monarch: { file: 'monarch.png', label: 'Butterfly' },
}
const probeHint = $('probe').textContent
let images = [],
  decodeTimes = [],
  worker,
  report,
  view,
  generation = 0,
  referenceKey = 0,
  // Which inputs came from files; a file stays until a sample or "Distort the reference" replaces it.
  ownReference = false,
  ownComparison = false
const palette = rampPalette()
const distorter = new Worker(asset('./distort-worker.mjs'), { type: 'module' })
const level = () => Number($('level').value) * STEP

/** Labels from the worker join English parts with a middle dot; each part is translated. */
const parts = (label) =>
  label
    .split(' · ')
    .map((part) => t(part))
    .join(' · ')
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
      t('Ready. Images are decoded; timing starts only when comparison begins.')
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
  let reading = t('no result yet')
  if (view) {
    const i = Math.floor(x / scale) - view.padX,
      j = Math.floor(y / scale) - view.padY,
      inside = i >= 0 && j >= 0 && i < view.map.width && j < view.map.height
    reading = inside
      ? t('local SSIM {score}', {
          score: number(view.map.data[j * view.map.width + i], 4),
        })
      : t('edge, no full window')
  }
  $('probe').textContent = `x ${x}, y ${y}: ${reading}`
  $('playground').classList.add('probing')
}
function describe(index, name, image) {
  $(index === 0 ? 'first-info' : 'second-info').textContent =
    `${name}, ${image.width}×${image.height}`
}
async function read(source, index, name, token) {
  const start = performance.now(),
    image = await loadImage(source)
  if (token !== generation) return
  if (image.width * image.height > 8_000_000)
    throw new Error(
      t(
        'Load an image of 8 million pixels or fewer. The playground does not resize.'
      )
    )
  images[index] = image
  decodeTimes[index] = performance.now() - start
  draw(index === 0 ? 'first' : 'second', image)
  describe(index, name, image)
  if (index === 0) referenceKey++
}

/** Keep the URL in step with the controls, so the current setup can be shared. */
function remember() {
  const url = new URL(location.href),
    sample = choice('sample'),
    distortion = choice('distortion')
  for (const [key, value] of [
    ['sample', !ownReference && sample?.value],
    ['distortion', !ownComparison && distortion?.value],
    ['mse', !ownComparison && String(level())],
    ['algorithm', choice('profile').value],
  ])
    if (value) url.searchParams.set(key, value)
    else url.searchParams.delete(key)
  history.replaceState(null, '', url)
}
/** Set the controls from the URL; unknown values keep the defaults. */
function restore() {
  const params = new URL(location.href).searchParams
  for (const [param, name] of [
    ['sample', 'sample'],
    ['distortion', 'distortion'],
    ['algorithm', 'profile'],
  ]) {
    const input = document.querySelector(
      `input[name="${name}"][value="${CSS.escape(params.get(param) || '')}"]`
    )
    if (input) input.checked = true
  }
  const mse = Number(params.get('mse'))
  if (params.has('mse') && Number.isFinite(mse))
    $('level').value = String(
      Math.max(0, Math.min(Number($('level').max), Math.round(mse / STEP)))
    )
  $('level-value').textContent = level()
}

/** Make the comparison from the reference with the chosen distortion and error. */
function distortion(token) {
  const name = choice('distortion').value,
    target = level()
  status(t('Making the comparison image…'))
  return new Promise((resolve, reject) => {
    distorter.onmessage = ({ data }) => {
      if (data.id !== token) return
      if (data.failed) return reject(new Error(data.error))
      resolve(data)
    }
    distorter.postMessage({
      id: token,
      key: referenceKey,
      image: images[0],
      name,
      target,
    })
  }).then((data) => {
    if (token !== generation) return
    images[1] = data.image
    decodeTimes[1] = 0
    draw('second', data.image)
    const label = document.querySelector(
      'input[name="distortion"]:checked + span'
    ).textContent
    const amount = t(data.amount.text, {
      value:
        data.amount.digits === undefined
          ? ''
          : number(data.amount.value, data.amount.digits),
    })
    $('second-info').textContent = t('{distortion}, {amount}, MSE {error}', {
      distortion: label,
      amount,
      error: number(data.error, 0),
    })
  })
}

/** Rebuild whatever the controls describe: the sample reference, the generated comparison,
 * then the score. `what` names the first input that changed. */
async function refresh(what) {
  cancel()
  clearResults()
  const token = ++generation
  $('run').disabled = true
  $('benchmark').disabled = true
  remember()
  try {
    if (what === 'sample') {
      ownReference = false
      const sample = SAMPLES[choice('sample').value]
      status(t('Decoding {name}…', { name: t(sample.label) }))
      images[0] = undefined
      await read(asset('./samples/' + sample.file), 0, t(sample.label), token)
    }
    if (token !== generation) return
    if (!ownComparison) await distortion(token)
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
  const token = ++generation
  if (index === 0) {
    ownReference = true
    for (const input of document.querySelectorAll('input[name="sample"]'))
      input.checked = false
  } else {
    ownComparison = true
    for (const input of document.querySelectorAll('input[name="distortion"]'))
      input.checked = false
  }
  images[index] = undefined
  $('run').disabled = true
  $('benchmark').disabled = true
  $('reset').hidden = !ownComparison
  remember()
  status(t('Decoding {name}…', { name: file.name }))
  try {
    await read(file, index, file.name, token)
    if (token !== generation) return
    // A new reference with a generated comparison makes that comparison again.
    if (index === 0 && !ownComparison) await distortion(token)
    if (token === generation) {
      cancel()
      if (!$('run').disabled) compare()
    }
  } catch (error) {
    if (token === generation)
      status(
        t('Could not load image: {reason}', { reason: error.message }),
        true
      )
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
$('sample').addEventListener('change', () => refresh('sample'))
/** Back to a generated comparison, with the last distortion picked. */
function useDistortion() {
  ownComparison = false
  $('reset').hidden = true
  if (!choice('distortion'))
    document.querySelector(
      `input[name="distortion"][value="${lastDistortion}"]`
    ).checked = true
  refresh('distortion')
}
let lastDistortion = choice('distortion')?.value || 'jpeg'
$('distortion').addEventListener('change', () => {
  lastDistortion = choice('distortion').value
  useDistortion()
})
// The slider updates its figure as it moves and makes a new image when it is let go.
$('level').addEventListener('input', () => {
  $('level-value').textContent = level()
})
$('level').addEventListener('change', () => {
  if (ownComparison) useDistortion()
  else refresh('level')
})
$('reset').addEventListener('click', useDistortion)
$('cancel').addEventListener('click', () => {
  cancel()
  status(t('Benchmark cancelled. Images remain available.'))
})
$('profile').addEventListener('change', () => {
  cancel()
  clearResults()
  remember()
  if (!$('run').disabled) compare()
})
function compare(mode = 'compare') {
  cancel()
  clearResults()
  const [a, b] = images
  if (a.width !== b.width || a.height !== b.height) {
    status(
      t(
        'Load two images with the same dimensions. The playground does not resize or crop.'
      ),
      true
    )
    return
  }
  if (Math.min(a.width, a.height) < WINDOW) {
    status(
      t(
        'Load images of at least 11×11 pixels. Smaller ones cannot hold one window.'
      ),
      true
    )
    return
  }
  $('run').disabled = true
  $('benchmark').disabled = true
  $('cancel').hidden = false
  status(t('Starting worker…'))
  worker = new Worker(asset('./benchmark-worker.mjs'), { type: 'module' })
  worker.onerror = (event) => {
    cancel()
    status(t('Benchmark failed: {reason}', { reason: event.message }), true)
  }
  worker.onmessage = ({ data }) => {
    if (data.progress) {
      status(
        t('Round {round}/3 · {label}', {
          round: data.progress.round,
          label: parts(data.progress.label),
        })
      )
      return
    }
    cancel()
    if (data.error) {
      status(t(data.error), true)
      return
    }
    report = data.report ? { ...data.report, decodeMs: decodeTimes } : undefined
    const result = data.result,
      profile = choice('profile')
    $('score').textContent = number(result.mssim, 6)
    $('scale').style.setProperty(
      '--score',
      Math.max(0, Math.min(1, result.mssim))
    )
    $('geometry').textContent = t('{width}×{height} local windows, {profile}', {
      width: result.ssim_map.width,
      height: result.ssim_map.height,
      profile: t(profile.dataset.label),
    })
    drawMap(result.ssim_map, a)
    // The usage example below the playground mirrors the call that produced this result.
    $('code-options').textContent =
      profile.value === 'weber'
        ? "{ ssim: 'weber', downsample: false, map: true }"
        : '{ map: true }'
    $('code-score').textContent = String(result.mssim)
    $('code-map').textContent = t('{width}×{height} local scores', {
      width: result.ssim_map.width,
      height: result.ssim_map.height,
    })
    if (report) {
      $('timings').replaceChildren()
      const max = Math.max(...report.rows.map((r) => r.medianMs))
      for (const row of report.rows) {
        const tr = document.createElement('tr')
        tr.classList.toggle('selected', row.id === profile.value)
        for (const value of [
          parts(row.label),
          parts(row.contract),
          number(row.score, 6),
        ]) {
          const cell = document.createElement('td')
          cell.textContent = value
          tr.append(cell)
        }
        const cell = document.createElement('td'),
          bar = document.createElement('span')
        bar.className = 'bar'
        bar.style.setProperty('--share', row.medianMs / max)
        cell.append(bar, `${number(row.medianMs, 3)} ms`)
        tr.append(cell)
        $('timings').append(tr)
      }
      $('decode').textContent = t(
        'Decode and pixel extraction: {times} (excluded). Each median uses 27 samples over 3 rounds. Import and display costs are excluded.',
        {
          times: decodeTimes.map((ms) => number(ms, 1) + ' ms').join(' + '),
        }
      )
    }
    $('results').hidden = false
    $('bench').hidden = !report
    status(
      report
        ? t(
            'Benchmark complete. Download includes raw samples and input hashes.'
          )
        : t('Comparison complete. Red marks where structure differs most.')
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
$('reset').hidden = true
restore()
lastDistortion = choice('distortion')?.value || lastDistortion
await refresh('sample')
