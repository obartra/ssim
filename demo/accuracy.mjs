/** Accuracy section: each library's distance from the scores the SSIM authors published,
 * and its agreement with human ratings on the authors' two image sets. */
const root = document.getElementById('accuracy')
if (root) {
  const data = JSON.parse(document.getElementById('accuracy-data').textContent),
    body = document.getElementById('accuracy-rows')
  // The rating columns share one axis. It is cut at 0.80 so the gaps can be seen;
  // position, not length, carries the value.
  const LOW = 0.8,
    HIGH = 0.96
  // What each kind of library computes, in the order the groups are drawn.
  const kinds = {
    gaussian: 'the configuration the SSIM authors published',
    box: 'uniform windows',
    block: 'non-overlapping windows',
  }
  const element = (tag, className, text) => {
    const node = document.createElement(tag)
    if (className) node.className = className
    if (text !== undefined) node.textContent = text
    return node
  }
  const along = (value) => (value - LOW) / (HIGH - LOW)
  /** 8.17e-14 as "8 × 10⁻¹⁴", with a real superscript. */
  function power(value, into) {
    const [mantissa, exponent] = value.toExponential(0).split('e')
    into.append(
      `${mantissa} × 10`,
      element('sup', '', `−${Math.abs(exponent)}`)
    )
  }
  function distance(row) {
    const cell = element('td', 'acc-distance')
    cell.dataset.label =
      'Distance from the published score. Bar: average. Line: largest.'
    const track = element('span', 'acc-track'),
      value = element('span', 'acc-value'),
      note = element('small')
    if (row.max < 1e-9) {
      track.append(element('i', 'acc-zero'))
      value.textContent = 'matches'
      note.append('within ')
      power(row.max, note)
    } else {
      const line = element('i', 'acc-line'),
        bar = element('i', 'acc-bar')
      line.style.setProperty('--to', row.max)
      bar.style.setProperty('--to', row.mean)
      track.append(line, bar)
      value.textContent = row.mean.toPrecision(2)
      note.textContent = `up to ${row.max.toFixed(2)}`
    }
    value.append(note)
    cell.append(track, value)
    return cell
  }
  function rating(row, set) {
    const cell = element('td', 'acc-rating')
    // Phones hide the column headings, so the label carries what the line marks.
    cell.dataset.label = `Human ratings, ${set}. Line: the authors’ ${data.authors[set].toFixed(3)}`
    const strip = element('span', 'acc-strip'),
      reference = element('i', 'acc-reference'),
      dot = element('i', 'acc-dot')
    reference.style.setProperty('--at', along(data.authors[set]))
    dot.style.setProperty('--at', along(row[set]))
    strip.append(reference, dot)
    cell.append(strip, element('span', 'acc-value', row[set].toFixed(3)))
    return cell
  }
  const rows = []
  for (const [family, about] of Object.entries(kinds)) {
    const group = element('tr', 'acc-group'),
      heading = element('th')
    heading.colSpan = 4
    heading.scope = 'colgroup'
    heading.append(element('b', '', data.families[family]), ' ', about)
    group.append(heading)
    rows.push(group)
    for (const row of data.rows.filter((entry) => entry.family === family)) {
      const line = element('tr', row.ours ? 'ours' : ''),
        label = element('th', 'acc-name')
      label.scope = 'row'
      label.append(element('b', '', row.library), ' ' + row.mode)
      line.append(label, distance(row), rating(row, 'LIVE'), rating(row, 'IVC'))
      rows.push(line)
    }
  }
  body.replaceChildren(...rows)
  for (const set of ['LIVE', 'IVC'])
    document.getElementById(`accuracy-${set}`).textContent =
      `${data.images[set]} images. Line: the authors’ ${data.authors[set].toFixed(3)}`
  document.getElementById('accuracy-status').textContent =
    `Recorded ${data.recorded} in Node ${data.node}.`
  // Bars and dots move into place when the section scrolls into view.
  if (matchMedia('(prefers-reduced-motion: reduce)').matches)
    root.classList.add('shown')
  else
    new IntersectionObserver(
      (entries, observer) => {
        if (!entries.some((entry) => entry.isIntersecting)) return
        observer.disconnect()
        root.classList.add('shown')
      },
      { threshold: 0.3 }
    ).observe(root)
}
