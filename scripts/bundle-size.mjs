import { build } from 'esbuild'
import { gzipSync, brotliCompressSync } from 'node:zlib'
import { readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
const sizes = []
for (const [name, path] of [
  ['Core ESM', 'dist/index.mjs'],
  ['Browser convenience ESM (includes core)', 'dist/browser.mjs'],
]) {
  const result = await build({
    entryPoints: [path],
    bundle: true,
    minify: true,
    format: 'esm',
    target: 'es2022',
    write: false,
  })
  const bytes = result.outputFiles[0].contents
  sizes.push({
    name,
    minifiedBytes: bytes.length,
    gzipBytes: gzipSync(bytes).length,
    brotliBytes: brotliCompressSync(bytes).length,
  })
}
const manifest = JSON.parse(await readFile('package.json', 'utf8'))
const report = {
  version: manifest.version,
  runtimeDependencies: Object.keys(manifest.dependencies || {}).length,
  bundleSha256: createHash('sha256')
    .update(await readFile('dist/index.mjs'))
    .digest('hex'),
  method:
    'esbuild ES2022 minified ESM; gzip and Brotli Node defaults; source maps excluded',
  sizes,
}
await writeFile('docs/bundle-size.json', JSON.stringify(report, null, 2) + '\n')
console.log(JSON.stringify(report, null, 2))

const readme = await readFile('README.md', 'utf8')
const core = sizes[0]
const gzip = (core.gzipBytes / 1024).toFixed(2)
await writeFile(
  'README.md',
  readme
    .replace(
      /<!-- BUNDLE_SIZE:START -->[\s\S]*?<!-- BUNDLE_SIZE:END -->/,
      `<!-- BUNDLE_SIZE:START -->\n\n**${gzip} KiB gzip.** The whole core, with no runtime dependencies. [See the measurement](docs/bundle-size.json).\n\n<!-- BUNDLE_SIZE:END -->`
    )
    // The header badge is static so it never depends on a third-party size service.
    .replace(
      /badge\/gzip-[\d.]+_KiB-141414" alt="[\d.]+ KiB gzip"/,
      `badge/gzip-${gzip}_KiB-141414" alt="${gzip} KiB gzip"`
    )
)
