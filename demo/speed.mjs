/** Speed section: recorded timings for SSIM.js beside other libraries, and the same
 * comparison run in the visitor's browser. */
import {
  lead as leadOf,
  sameScores as same,
  summary,
} from './speed-summary.mjs'
import { t, locale } from './i18n.mjs'

const root = document.getElementById('speed')
if (root) {
  const data = JSON.parse(document.getElementById('speed-data').textContent),
    libraries = new Map(data.libraries.map((entry) => [entry.id, entry])),
    lanes = document.getElementById('speed-lanes'),
    status = document.getElementById('speed-status'),
    scale = document.getElementById('speed-scale'),
    runButton = document.getElementById('speed-run'),
    recordedButton = document.getElementById('speed-recorded'),
    still = matchMedia('(prefers-reduced-motion: reduce)').matches,
    live = {}
  // What each kind of library computes, in the order the groups are drawn.
  const kinds = {
    gaussian: t(
      'weighted windows, the configuration the SSIM authors published'
    ),
    box: t('uniform windows'),
    block: t('non-overlapping windows, so less work on each image'),
    earlier: t('releases before 5, at their defaults'),
  }
  let showLive = false,
    worker,
    running = false,
    visible = false

  const selected = () =>
    root.querySelector('input[name="speed-workload"]:checked').value
  const format = locale === 'en' ? 'en-US' : locale
  const fixed = (value, digits) =>
    value.toLocaleString('en-US', {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    })
  const milliseconds = (value) =>
    fixed(value, value >= 100 ? 0 : value >= 10 ? 1 : 2) + ' ms'
  const times = (value) => fixed(value, value >= 10 ? 0 : 1)
  const recorded = (id) =>
    data.workloads.find((workload) => workload.id === id).rows
  const current = () => (showLive && live[selected()]) || recorded(selected())

  /** One SSIM.js row against a named row, or against the fastest row from another
   * library. A ratio below 1 means the other row is ahead. */
  const lead = (rows, card) => leadOf(libraries, rows, card)
  /** A library with more than one row is named with its mode. */
  const repeated = (entry) =>
    data.libraries.filter((other) => other.library === entry.library).length > 1
  /** True when two recorded rows returned the same score on every image pair. */
  const sameScores = (first, second) => same(data, first, second)
  function count(element, to) {
    cancelAnimationFrame(element.frame)
    if (still || !visible) {
      element.textContent = times(to)
      return
    }
    const start = performance.now()
    const step = (now) => {
      const progress = Math.min(1, (now - start) / 900),
        eased = 1 - (1 - progress) ** 3
      element.textContent = times(1 + (to - 1) * eased)
      if (progress < 1) element.frame = requestAnimationFrame(step)
    }
    element.frame = requestAnimationFrame(step)
  }
  function render() {
    const rows = current(),
      fromBrowser = showLive && live[selected()]
    for (const card of root.querySelectorAll('.speed-stats > div')) {
      const { ours, against, kind } = card.dataset,
        { ratio, other } = lead(rows, card.dataset),
        ahead = ratio >= 1
      count(card.querySelector('.speed-figure'), ahead ? ratio : 1 / ratio)
      const named =
          other.library + (repeated(other) ? ' ' + t(other.mode) : ''),
        same = against && sameScores(ours, against)
      card.querySelector('.speed-claim').textContent = against
        ? ahead
          ? same
            ? t('faster than {named}, at the same scores', { named })
            : t('faster than {named}', { named })
          : same
            ? t('slower than {named}, at the same scores', { named })
            : t('slower than {named}', { named })
        : ahead
          ? t('faster than the next-fastest JavaScript {kind}, {named}', {
              kind: t(kind),
              named,
            })
          : t('slower than the fastest JavaScript {kind} here, {named}', {
              kind: t(kind),
              named,
            })
    }
    // One axis for every lane. A library far slower than SSIM.js would flatten the rest,
    // so its lane is drawn full and marked as off the scale.
    const limit =
        12 *
        Math.max(
          ...rows
            .filter((row) => libraries.get(row.id).ours)
            .map((row) => row.medianMs)
        ),
      full = Math.max(
        ...rows.map((row) => row.medianMs).filter((value) => value <= limit)
      )
    scale.textContent = t('Full width is {value}.', {
      value: milliseconds(full),
    })
    // Like beside like: one group per kind of measurement, fastest first within each.
    const items = []
    for (const [family, about] of Object.entries(kinds)) {
      const group = rows.filter(
        (row) => libraries.get(row.id).family === family
      )
      if (!group.length) continue
      const heading = document.createElement('li')
      heading.className = 'lane-group'
      const title = document.createElement('b')
      title.textContent = t(data.families[family])
      heading.append(title, ' ', about)
      items.push(heading)
      for (const row of group) {
        const entry = libraries.get(row.id),
          item = document.createElement('li'),
          off = row.medianMs > full
        item.className =
          'lane' + (entry.ours ? ' ours' : '') + (off ? ' off' : '')
        item.style.setProperty('--share', Math.min(1, row.medianMs / full))
        const name = document.createElement('span')
        name.className = 'lane-name'
        const library = document.createElement('b')
        library.textContent = entry.library
        name.append(library)
        if (entry.ours || entry.family === 'earlier' || repeated(entry))
          name.append(' ' + t(entry.mode))
        const track = document.createElement('span')
        track.className = 'lane-track'
        track.append(document.createElement('i'))
        const time = document.createElement('span')
        time.className = 'lane-time'
        time.textContent = milliseconds(row.medianMs)
        if (off) {
          const note = document.createElement('small')
          note.textContent = t('off the scale')
          time.append(note)
        }
        item.append(name, track, time)
        items.push(item)
      }
    }
    lanes.replaceChildren(...items)
    recordedButton.hidden = !fromBrowser
    status.textContent = fromBrowser
      ? t(
          'Measured in this browser just now. One short run, so expect some noise.'
        )
      : t('Recorded {date} in Node {node} on {cpu}.', {
          date: data.date,
          node: data.environment.node.replace(/^v/, ''),
          cpu: data.environment.cpu
            .replace(/\((R|TM)\)|CPU /g, '')
            .replace(/\s+/g, ' '),
        })
    status.classList.remove('error')
  }

  function stop() {
    worker?.terminate()
    worker = undefined
    running = false
    root.classList.remove('measuring')
    runButton.textContent = live[selected()]
      ? t('Run again')
      : t('Run it in your browser')
  }
  const once = (workload, id) =>
    new Promise((resolve, reject) => {
      worker = new Worker(new URL('./speed-worker.mjs', import.meta.url), {
        type: 'module',
      })
      worker.onerror = (event) => reject(new Error(event.message))
      worker.onmessage = ({ data: row }) =>
        row.error ? reject(new Error(row.error)) : resolve(row)
      worker.postMessage({ workload, id })
    }).finally(() => worker?.terminate())
  async function run() {
    if (running) {
      stop()
      render()
      return
    }
    const workload = selected(),
      ids = data.libraries.map((entry) => entry.id),
      rows = []
    running = true
    root.classList.add('measuring')
    runButton.textContent = t('Stop')
    try {
      for (const [index, id] of ids.entries()) {
        const entry = libraries.get(id)
        status.textContent = t('Timing {name}, {index} of {total}…', {
          name: entry.library + (entry.ours ? ' ' + t(entry.mode) : ''),
          index: index + 1,
          total: ids.length,
        })
        const row = await once(workload, id)
        if (!running || selected() !== workload) return
        rows.push(row)
      }
      live[workload] = rows.sort((a, b) => a.medianMs - b.medianMs)
      showLive = true
      stop()
      render()
    } catch (error) {
      if (!running) return
      stop()
      render()
      status.textContent = t('The run stopped: {reason}', {
        reason: error.message,
      })
      status.classList.add('error')
    }
  }

  runButton.addEventListener('click', run)
  recordedButton.addEventListener('click', () => {
    showLive = false
    render()
  })
  root.addEventListener('change', (event) => {
    if (event.target.name !== 'speed-workload') return
    if (running) stop()
    showLive = Boolean(live[selected()])
    runButton.textContent = live[selected()]
      ? t('Run again')
      : t('Run it in your browser')
    render()
  })
  // The recorded figures across all image pairs, in the words the README uses.
  document.getElementById('speed-summary').textContent = t(
    'Across these image pairs, {summary}',
    { summary: summary(data, { t, locale: format }) }
  )
  // Without motion there is nothing to hold back for.
  if (still) {
    visible = true
    root.classList.add('racing')
  }
  render()
  // Bars and figures start moving when the section scrolls into view.
  new IntersectionObserver(
    (entries, observer) => {
      if (!entries.some((entry) => entry.isIntersecting)) return
      observer.disconnect()
      visible = true
      root.classList.add('racing')
      render()
    },
    { threshold: 0.25 }
  ).observe(root)
}
