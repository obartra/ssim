/** Distortion explorer: one image altered five ways at the same pixel error, scored side by side. */
import { loadImage } from './ssim/browser.mjs'
import { rampPalette } from './ramp.mjs'
import { t, number } from './i18n.mjs'

const root = document.getElementById('explorer'),
  slider = document.getElementById('explorer-level'),
  status = document.getElementById('explorer-status'),
  STEP = 12
let worker, busy, pending
const target = () => Number(slider.value) * STEP
function label() {
  document.getElementById('explorer-value').textContent = target()
  slider.setAttribute(
    'aria-valuetext',
    t('Mean squared error {value}', { value: target() })
  )
}
function request() {
  if (!worker) return
  if (busy) {
    // Keep only the newest position while the worker is still on the last one.
    pending = true
    return
  }
  busy = true
  worker.postMessage({ type: 'level', target: target() })
}
function paint(canvas, pixels, width, height) {
  canvas.width = width
  canvas.height = height
  canvas
    .getContext('2d')
    .putImageData(new ImageData(pixels, width, height), 0, 0)
}
function show({ tiles, width, height, target: shown }) {
  for (const tile of tiles) {
    const element = root.querySelector(`[data-kind="${tile.name}"]`)
    paint(element.querySelector('.tile-image'), tile.image, width, height)
    paint(
      element.querySelector('.tile-map'),
      tile.map,
      tile.mapWidth,
      tile.mapHeight
    )
    element.querySelector('.tile-score').textContent = number(tile.score, 4)
    element.querySelector('.tile-error').textContent = number(tile.error, 0)
    element.querySelector('.tile-amount').textContent = t(tile.amount.text, {
      value:
        tile.amount.digits === undefined
          ? ''
          : number(tile.amount.value, tile.amount.digits),
    })
    // The link opens the playground at this tile's distortion and error.
    const link = element.querySelector('.tile-open')
    if (link) {
      const url = new URL(link.href)
      url.searchParams.set('mse', String(shown))
      link.href = url.href
    }
    element
      .querySelector('.scale')
      .style.setProperty('--score', Math.max(0, Math.min(1, tile.score)))
  }
  root.classList.add('ready')
  root.dataset.level = String(shown)
  const off = tiles.some(
    (tile) =>
      tile.name !== 'identical' &&
      Math.abs(tile.error - shown) > Math.max(2, shown * 0.02)
  )
  status.textContent = !shown
    ? t('No error, so every version is the reference and every score is 1.')
    : off
      ? t(
          'Not every distortion can reach this error; each tile shows the error it reached.'
        )
      : t(
          'Every altered version has the same pixel error. Their scores differ.'
        )
}
async function start() {
  status.textContent = t('Preparing the reference image…')
  try {
    const image = await loadImage(
      new URL('./samples/Q1.gif', import.meta.url).href
    )
    worker = new Worker(new URL('./explorer-worker.mjs', import.meta.url), {
      type: 'module',
    })
    worker.onerror = (event) => {
      status.textContent = t('The explorer could not start: {reason}', {
        reason: event.message,
      })
      status.classList.add('error')
    }
    worker.onmessage = ({ data }) => {
      if (data.type === 'error') {
        status.textContent = t('The explorer stopped: {reason}', {
          reason: data.message,
        })
        status.classList.add('error')
        return
      }
      if (data.type === 'level') show(data)
      busy = false
      if (data.type === 'ready' || pending) {
        pending = false
        request()
      }
    }
    busy = true
    worker.postMessage({
      type: 'init',
      image,
      palette: rampPalette(),
      targets: Array.from(
        { length: Number(slider.max) + 1 },
        (_, step) => step * STEP
      ),
    })
  } catch (error) {
    status.textContent = t('The explorer could not load its image: {reason}', {
      reason: error.message,
    })
    status.classList.add('error')
  }
}
if (root) {
  slider.addEventListener('input', () => {
    label()
    request()
  })
  document
    .getElementById('explorer-maps')
    .addEventListener('change', (event) => {
      root.classList.toggle('no-maps', !event.target.checked)
    })
  // The maps start folded away, so the tiles compare distortion and score first; the
  // checkbox brings them back.
  root.classList.toggle(
    'no-maps',
    !document.getElementById('explorer-maps').checked
  )
  label()
  // Start work only when the section is near the viewport.
  new IntersectionObserver(
    (entries, observer) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        observer.disconnect()
        start()
      }
    },
    { rootMargin: '600px' }
  ).observe(root)
}
