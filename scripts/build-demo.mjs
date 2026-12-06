import { build } from 'esbuild'
import { mkdir, cp, copyFile, readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { resolve } from 'node:path'
import { accuracyData } from './accuracy-data.mjs'
await mkdir('demo/dist', { recursive: true })
for (const name of [
  'style.css',
  'mark.svg',
  'icon.svg',
  'icon.png',
  'apple-touch-icon.png',
  'social.png',
  'playground.png',
  'playground.mjs',
  'home.mjs',
  'distortions.mjs',
  'distort-worker.mjs',
  'ramp.mjs',
  'benchmark-worker.mjs',
  'explorer.mjs',
  'explorer-worker.mjs',
  'accuracy.mjs',
  'speed.mjs',
  'speed-worker.mjs',
  'speed-fixtures.mjs',
  'speed-adapters.mjs',
  'speed-summary.mjs',
  'i18n.mjs',
  'site.mjs',
])
  await copyFile('demo/' + name, 'demo/dist/' + name)
const { version } = JSON.parse(await readFile('package.json', 'utf8'))
// The speed section draws the recorded comparison; `<` is escaped so the data cannot end its script element.
const speed = JSON.stringify(
  JSON.parse(await readFile('docs/benchmarks/library-speed.json', 'utf8'))
).replaceAll('<', '\\u003c')
const accuracy = JSON.stringify(await accuracyData()).replaceAll('<', '\\u003c')
await writeFile(
  'demo/dist/playground.html',
  (await readFile('demo/playground.html', 'utf8')).replaceAll(
    '__VERSION__',
    version
  )
)
await writeFile(
  'demo/dist/index.html',
  (await readFile('demo/index.html', 'utf8'))
    .replaceAll('__VERSION__', version)
    .replace('__SPEED_DATA__', () => speed)
    .replace('__ACCURACY_DATA__', () => accuracy)
)
await cp('demo/fonts', 'demo/dist/fonts', { recursive: true })
await cp('dist', 'demo/dist/ssim', { recursive: true })
await mkdir('demo/dist/samples', { recursive: true })
// The explorer and the playground start from the authors' Einstein portrait; the playground
// also offers three photos from the LIVE set (see demo/samples/SOURCES.md).
await copyFile('spec/samples/einstein/Q1.gif', 'demo/dist/samples/Q1.gif')
for (const name of ['parrots.png', 'lighthouse.png', 'monarch.png'])
  await copyFile('demo/samples/' + name, 'demo/dist/samples/' + name)
// Other libraries, bundled for the benchmark and the speed comparison. They are pinned in
// benchmarks/libraries and never ship in the npm package.
const libraries = 'benchmarks/libraries'
await build({
  stdin: {
    contents:
      "export * from './browser.mjs'; export { blazeGaussian as gaussian, blazeBox as box } from './browser.mjs'",
    resolveDir: resolve(libraries),
  },
  bundle: true,
  format: 'esm',
  minify: true,
  target: 'es2022',
  // The earlier SSIM.js builds are UMD and name `window` or `self`; workers have no `window`.
  define: { window: 'globalThis', self: 'globalThis' },
  outfile: 'demo/dist/comparators.mjs',
})
const comparators = {}
let licenses =
  '# Comparator licenses\n\nThe benchmark and the speed comparison bundle these libraries. Each keeps its own license.\n'
for (const [name, license] of [
  ['@blazediff/ssim', 'LICENSE.md'],
  ['image-ssim', 'LICENSE'],
  ['ssim-v3', 'LICENSE'],
  ['ssim-v4', 'LICENSE'],
]) {
  const folder = `${libraries}/node_modules/${name}/`
  const manifest = JSON.parse(await readFile(folder + 'package.json', 'utf8'))
  comparators[name] = manifest.version
  const text = (await readFile(folder + license, 'utf8'))
    .trim()
    .replace(/^#+\s*/gm, '')
  licenses += `\n## ${manifest.name} ${manifest.version}\n\n\`\`\`text\n${text}\n\`\`\`\n`
}
await writeFile('demo/dist/COMPARATOR-LICENSE.md', licenses)
const files = ['ssim/index.mjs', 'ssim/browser.mjs', 'comparators.mjs']
await writeFile(
  'demo/dist/build.json',
  JSON.stringify(
    {
      version,
      comparators,
      hashes: Object.fromEntries(
        await Promise.all(
          files.map(async (file) => [
            file,
            createHash('sha256')
              .update(await readFile('demo/dist/' + file))
              .digest('hex'),
          ])
        )
      ),
    },
    null,
    2
  ) + '\n'
)
console.log(
  'Built local demo in demo/dist; comparator dependencies are not part of the npm library'
)
await import('./build-site.mjs')
