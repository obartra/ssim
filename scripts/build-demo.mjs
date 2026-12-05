import { build } from 'esbuild'
import { mkdir, cp, copyFile, readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { resolve } from 'node:path'
await mkdir('demo/dist', { recursive: true })
for (const name of [
  'index.html',
  'style.css',
  'app.mjs',
  'benchmark-worker.mjs',
])
  await copyFile('demo/' + name, 'demo/dist/' + name)
await cp('dist', 'demo/dist/ssim', { recursive: true })
await mkdir('demo/dist/samples', { recursive: true })
for (const name of [
  'Q1.gif',
  'Q0662.gif',
  'Q0988.gif',
  'Q0840.gif',
  'Q0694.gif',
  'Q0913.gif',
])
  await copyFile('spec/samples/einstein/' + name, 'demo/dist/samples/' + name)
await build({
  stdin: {
    contents:
      "export { default as gaussian } from '@blazediff/ssim'; export { default as box } from '@blazediff/ssim/hitchhikers-ssim'",
    resolveDir: resolve('benchmarks/competitors'),
  },
  bundle: true,
  format: 'esm',
  minify: true,
  target: 'es2022',
  outfile: 'demo/dist/comparators.mjs',
})
await copyFile(
  'benchmarks/competitors/node_modules/@blazediff/ssim/LICENSE.md',
  'demo/dist/COMPARATOR-LICENSE.md'
)
const files = ['ssim/index.mjs', 'ssim/browser.mjs', 'comparators.mjs']
await writeFile(
  'demo/dist/build.json',
  JSON.stringify(
    {
      version: JSON.parse(await readFile('package.json', 'utf8')).version,
      comparator: '@blazediff/ssim@2.0.0',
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
