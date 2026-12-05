/** Time SSIM.js beside other JavaScript SSIM libraries on the same decoded pixels, each
 * at its defaults and returning one score. The site's speed section and
 * its in-browser run use the same image pairs and the same adapters.
 *
 *   npm run build
 *   npm ci --prefix benchmarks/libraries
 *   npm run benchmark:libraries
 *
 * `node scripts/compare-libraries.mjs --render` rewrites the pages from the recorded report.
 */
import { createHash } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { readFile, writeFile } from 'node:fs/promises'
import { cpus } from 'node:os'
import { parseArgs } from 'node:util'
import { ssim } from '../dist/index.mjs'
import { workloads } from '../demo/speed-fixtures.mjs'
import { adapters, families, measure, median } from '../demo/speed-adapters.mjs'

const { values } = parseArgs({
  options: {
    output: { type: 'string' },
    rounds: { type: 'string' },
    child: { type: 'string' },
    render: { type: 'boolean' },
  },
})
const rounds = Number(values.rounds ?? 9)
const root = new URL('../', import.meta.url)
const canonical = 'docs/benchmarks/library-speed.json'
// `--render` rewrites the pages from the recorded report without timing anything.
if (values.render) {
  await publish(JSON.parse(await readFile(new URL(canonical, root), 'utf8')))
  process.exit(0)
}
const packages = ['@blazediff/ssim', 'image-ssim']
const lib = { ssim, ...(await import('../benchmarks/libraries/browser.mjs')) }
const list = adapters(lib)
const sha256 = (...parts) => {
  const hash = createHash('sha256')
  for (const part of parts) hash.update(part)
  return hash.digest('hex')
}

// A child process times one library on every image pair and prints its samples. One
// library per process keeps another library's compiled code and garbage out of the timing.
if (values.child) {
  const item = list.find(({ id }) => id === values.child)
  const output = {}
  for (const workload of workloads) {
    const { a, b } = workload.make(),
      before = sha256(a.data, b.data),
      samples = measure(item.run, a, b, { now: () => performance.now() }),
      result = item.run(a, b)
    if (sha256(a.data, b.data) !== before)
      throw new Error(`${item.id} changed its input on ${workload.id}`)
    output[workload.id] = {
      samples,
      result,
      inputSha256: before,
      width: a.width,
      height: a.height,
    }
  }
  console.log(JSON.stringify(output))
  process.exit(0)
}

const collected = Object.fromEntries(
  workloads.map(({ id }) => [
    id,
    Object.fromEntries(list.map((i) => [i.id, []])),
  ])
)
const details = {}
for (let round = 0; round < rounds; round++)
  for (let offset = 0; offset < list.length; offset++) {
    const item = list[(offset + round) % list.length]
    const child = spawnSync(
      process.execPath,
      [fileURLToPath(import.meta.url), '--child', item.id],
      { encoding: 'utf8', maxBuffer: 1 << 26 }
    )
    if (child.status !== 0)
      throw new Error(`${item.id} failed: ${child.stderr || child.stdout}`)
    for (const [id, entry] of Object.entries(JSON.parse(child.stdout))) {
      collected[id][item.id].push(...entry.samples)
      details[id] ??= entry
      if (details[id].inputSha256 !== entry.inputSha256)
        throw new Error('Libraries saw different pixels on ' + id)
      details[id].results = { ...details[id].results, [item.id]: entry.result }
    }
    process.stderr.write(`round ${round + 1}/${rounds} ${item.id}\n`)
  }
const results = workloads.map((workload) => {
  const samples = collected[workload.id],
    detail = details[workload.id]
  const rows = list
    .map(({ id }) => ({
      id,
      medianMs: median(samples[id]),
      minMs: Math.min(...samples[id]),
      maxMs: Math.max(...samples[id]),
      samples: samples[id].length,
      result: detail.results[id],
    }))
    .sort((x, y) => x.medianMs - y.medianMs)
  console.log(`\n${workload.label}, ${workload.change}`)
  for (const row of rows)
    console.log(
      `  ${row.id.padEnd(22)} ${row.medianMs.toFixed(3).padStart(10)} ms  ${row.minMs.toFixed(3).padStart(10)} to ${row.maxMs.toFixed(3)}  (${row.samples} samples)`
    )
  return {
    id: workload.id,
    label: workload.label,
    change: workload.change,
    width: detail.width,
    height: detail.height,
    inputSha256: detail.inputSha256,
    rows,
  }
})

const versions = {
  'ssim.js': JSON.parse(await readFile(new URL('package.json', root), 'utf8'))
    .version,
}
const installed = async (name) =>
  JSON.parse(
    await readFile(
      new URL(`benchmarks/libraries/node_modules/${name}/package.json`, root),
      'utf8'
    )
  ).version
for (const name of packages) versions[name] = await installed(name)
versions['ssim.js, earlier releases'] =
  `${await installed('ssim-v3')} and ${await installed('ssim-v4')}`
const report = {
  date: new Date().toISOString().slice(0, 10),
  environment: {
    node: process.version,
    platform: process.platform,
    arch: process.arch,
    cpu: cpus()[0].model.trim(),
  },
  protocol: {
    input:
      'decoded RGBA pixels already in memory; identical buffers for every library',
    output: 'one number per call, each library at its defaults',
    timing: `${rounds} rounds, library order rotated each round, a fresh process for every library in every round; warm calls first, then batches of calls sized to about 8 ms; the figure is the median of all samples`,
    excluded: 'imports, image decoding and process start',
  },
  versions,
  families,
  libraries: list.map(({ id, library, mode, family, ours }) => ({
    id,
    library,
    mode,
    family,
    ...(ours && { ours }),
  })),
  workloads: results,
}
const text = JSON.stringify(report, null, 2) + '\n'
if (!values.output) console.log(text)
else {
  await writeFile(values.output, text)
  if (values.output.endsWith(canonical)) await publish(report)
}

/** Write the recorded figures into the pages that quote them: the comparison page's
 * table, and one sentence in the README and on the research page. */
async function publish(report) {
  const names = new Map(report.libraries.map((item) => [item.id, item])),
    results = report.workloads,
    time = (workload, id) => workload.rows.find((row) => row.id === id).medianMs
  const milliseconds = (value) =>
    value >= 100
      ? Math.round(value).toLocaleString('en-US')
      : value.toPrecision(3)
  const label = (item) =>
    item.library +
    (item.ours || item.library === '@blazediff/ssim' ? ' ' + item.mode : '')
  const table = [
    `| Library | Kind | ${results.map((workload) => workload.label).join(' | ')} |`,
    `| --- | --- | ${results.map(() => '---:').join(' | ')} |`,
    ...results[0].rows.map(({ id }) => {
      const item = names.get(id)
      return `| ${label(item)} | ${report.families[item.family]} | ${results.map((workload) => milliseconds(time(workload, id))).join(' | ')} |`
    }),
    '',
    `Median milliseconds for one comparison, fastest first on the first image pair. Recorded ${report.date} in Node ${report.environment.node.slice(1)} on ${report.environment.cpu.replace(/\((R|TM)\)/g, '')}. Versions: ${Object.entries(
      report.versions
    )
      .map(([name, version]) => `${name} ${version}`)
      .join(', ')}.`,
  ].join('\n')
  // Each algorithm against the next-fastest JavaScript library of its kind, and Weber
  // against 3.5.0.
  const range = (ours, pick) => {
    const ratios = results.map(
        (workload) => pick(workload) / time(workload, ours)
      ),
      digits = (value) => value.toFixed(value >= 10 ? 0 : 1)
    return `${digits(Math.min(...ratios))} to ${digits(Math.max(...ratios))} times`
  }
  // The next-fastest row from another library: within one kind of SSIM, or of any kind.
  const next = (family) => (workload) =>
    Math.min(
      ...workload.rows
        .filter(({ id }) => {
          const item = names.get(id)
          return (
            !item.ours &&
            item.family !== 'earlier' &&
            (!family || item.family === family)
          )
        })
        .map((row) => row.medianMs)
    )
  const figures = `Gaussian runs ${range('ssimjs-gaussian', next('gaussian'))} as fast as the next-fastest JavaScript Gaussian SSIM in wide use, and Weber ${range('ssimjs-weber', next())} as fast as the next-fastest of any kind. Against ssim.js 3.5.0, Weber runs ${range('ssimjs-weber', (workload) => time(workload, 'ssimjs-3'))} as fast.`
  for (const [file, marker, body] of [
    ['docs/Comparison.md', 'LIBRARY_SPEED', table],
    [
      'README.md',
      'SPEED_SUMMARY',
      `**Timed against other SSIM libraries.** ${figures} [See every library and run it yourself](https://obartra.github.io/ssim/#speed-section).`,
    ],
    ['demo/research.md', 'SPEED_SUMMARY', figures],
  ]) {
    const target = new URL(file, root),
      block = new RegExp(
        `<!-- ${marker}:START -->[\\s\\S]*?<!-- ${marker}:END -->`
      ),
      current = await readFile(target, 'utf8')
    if (!block.test(current))
      throw new Error(`Missing ${marker} marker in ${file}`)
    await writeFile(
      target,
      current.replace(
        block,
        `<!-- ${marker}:START -->\n\n${body}\n\n<!-- ${marker}:END -->`
      )
    )
  }
}
