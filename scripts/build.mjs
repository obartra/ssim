import { rm, readFile, writeFile } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import { build } from 'esbuild'

await rm('dist', { recursive: true, force: true })
execFileSync(process.execPath, ['node_modules/typescript/bin/tsc'], {
  stdio: 'inherit',
})
const shared = {
  entryPoints: ['src/index.ts'],
  bundle: true,
  target: 'es2022',
  sourcemap: true,
}
await Promise.all([
  build({ ...shared, format: 'esm', outfile: 'dist/index.mjs' }),
  build({
    ...shared,
    entryPoints: ['src/browser.ts'],
    format: 'esm',
    outfile: 'dist/browser.mjs',
  }),
  build({
    ...shared,
    format: 'iife',
    globalName: 'ssim',
    minify: true,
    outfile: 'dist/ssim.web.js',
  }),
])

// ESM declarations require explicit relative extensions under NodeNext resolution.
for (const name of ['index', 'browser']) {
  const declarations = await readFile(`dist/${name}.d.ts`, 'utf8')
  await writeFile(
    `dist/${name}.d.mts`,
    declarations.replace(
      /(from\s+['"])(\.\.?\/[^'"]+)(['"])/g,
      (_, before, path, after) => `${before}${path}.js${after}`
    )
  )
}
