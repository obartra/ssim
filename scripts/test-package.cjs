const assert = require('node:assert/strict')
const { execFileSync } = require('node:child_process')
const { mkdtempSync, readFileSync, rmSync, writeFileSync } = require('node:fs')
const { tmpdir } = require('node:os')
const { join } = require('node:path')
const { pathToFileURL } = require('node:url')
const vm = require('node:vm')
const baseline = require('ssim-legacy')
function npm(args, options = {}) {
  // npm is a .cmd shim on Windows. Run its JS entry point with Node instead
  // of asking execFileSync to execute a shell script; npm run sets this path.
  return process.env.npm_execpath
    ? execFileSync(
        process.execPath,
        [process.env.npm_execpath, ...args],
        options
      )
    : execFileSync('npm', args, options)
}

async function main() {
  const directory = mkdtempSync(join(tmpdir(), 'ssim-package-'))
  try {
    const [pack] = JSON.parse(
      npm(
        ['pack', '--ignore-scripts', '--json', '--pack-destination', directory],
        { encoding: 'utf8' }
      )
    )
    for (const name of [
      'dist/index.js',
      'dist/index.d.ts',
      'dist/index.d.mts',
      'dist/index.mjs',
      'dist/browser.mjs',
      'dist/browser.d.mts',
      'dist/ssim.web.js',
      'LICENSE',
      'README.md',
    ]) {
      assert(
        pack.files.some((file) => file.path === name),
        `Missing ${name}`
      )
    }
    assert(
      !pack.files.some((file) => /^(benchmarks|demo|docs)\//.test(file.path)),
      'Comparison tools, demo and research documentation must not ship in the library'
    )
    writeFileSync(join(directory, 'package.json'), '{"private":true}')
    npm(
      [
        'install',
        '--offline',
        '--ignore-scripts',
        '--no-audit',
        '--no-fund',
        join(directory, pack.filename),
      ],
      { cwd: directory, stdio: 'pipe' }
    )
    const root = join(directory, 'node_modules/ssim.js')
    const commonjs = require(root)
    const esm = await import(pathToFileURL(join(root, 'dist/index.mjs')))
    const native = await import(pathToFileURL(join(root, 'dist/index.js')))
    assert.equal(esm.default, esm.ssim)
    assert.equal(commonjs.default, commonjs.ssim)
    assert.equal(native.ssim, commonjs.ssim)
    const code = readFileSync(join(root, 'dist/ssim.web.js'), 'utf8')
    const browser = {}
    vm.runInNewContext(code, browser)
    const bundle = await require('esbuild').build({
      stdin: {
        contents: "export { ssim } from 'ssim.js'",
        resolveDir: directory,
      },
      bundle: true,
      platform: 'browser',
      format: 'esm',
      write: false,
    })
    const bundled = await import(
      'data:text/javascript;base64,' +
        Buffer.from(bundle.outputFiles[0].text).toString('base64')
    )
    const implementations = [commonjs, esm, native, browser.ssim, bundled]
    for (const implementation of implementations) {
      const image = { width: 16, height: 16, data: new Uint8Array(1024) }
      for (const algorithm of ['fast', 'original', 'bezkrovny'])
        assert.throws(
          () => implementation.ssim(image, image, { ssim: algorithm }),
          /ssim must be gaussian or weber/
        )
    }
    assert(
      !pack.files.some((file) =>
        /(?:^|\/)(?:originalSsim|bezkrovnySsim|ssim)\.(?:js|ts|d.ts)(?:\.map)?$/.test(
          file.path
        )
      ),
      'Removed kernels must not ship'
    )
    let cases = 0
    function image(width, height, offset) {
      return {
        width,
        height,
        data: Uint8ClampedArray.from({ length: width * height * 4 }, (_, i) =>
          i % 4 === 3 ? 255 : (i * 31 + Math.floor(i / 17) + offset) % 256
        ),
      }
    }
    const normalize = (result) => {
      assert(Number.isFinite(result.mssim), 'Non-finite mean score')
      assert(
        result.ssim_map.data.every(Number.isFinite),
        'Non-finite map score'
      )
      return JSON.parse(
        JSON.stringify({ mssim: result.mssim, ssim_map: result.ssim_map })
      )
    }
    for (const [width, height] of [
      [16, 16],
      [32, 24],
      [96, 80],
    ]) {
      for (const ssim of ['weber']) {
        for (const downsample of [false, 'original', 'fast']) {
          for (const rgb2grayVersion of ['integer', 'original']) {
            const a = image(width, height, 0)
            for (const b of [a, image(width, height, 11)]) {
              const options = { ssim, downsample, rgb2grayVersion, maxSize: 32 }
              const expected = normalize(baseline.ssim(a, b, options))
              options.map = true
              for (const implementation of implementations) {
                const actual = normalize(implementation.ssim(a, b, options))
                assert(Math.abs(actual.mssim - expected.mssim) < 1e-12)
                assert.equal(
                  actual.ssim_map.data.length,
                  expected.ssim_map.data.length
                )
                for (let i = 0; i < actual.ssim_map.data.length; i++) {
                  assert(
                    Math.abs(
                      actual.ssim_map.data[i] - expected.ssim_map.data[i]
                    ) < 1e-12
                  )
                }
                assert.equal(actual.ssim_map.width, expected.ssim_map.width)
                assert.equal(actual.ssim_map.height, expected.ssim_map.height)
              }
              cases++
            }
          }
        }
      }
    }
    const local = require('../dist/index.js')
    for (const [width, height] of [
      [16, 16],
      [32, 24],
      [96, 80],
    ]) {
      const a = image(width, height, 0),
        b = image(width, height, 11)
      const options = { ssim: 'gaussian', maxSize: 32, map: true }
      const expected = normalize(local.ssim(a, b, options))
      for (const implementation of implementations) {
        const actual = normalize(implementation.ssim(a, b, options))
        assert.equal(actual.ssim_map.width, expected.ssim_map.width)
        assert.equal(actual.ssim_map.height, expected.ssim_map.height)
        assert(Math.abs(actual.mssim - expected.mssim) < 1e-12)
        for (let i = 0; i < expected.ssim_map.data.length; i++)
          assert(
            Math.abs(actual.ssim_map.data[i] - expected.ssim_map.data[i]) <
              1e-12
          )
      }
    }
    for (const implementation of implementations) {
      const pixels = image(16, 16, 0)
      assert.throws(
        () =>
          implementation.ssim({ ...pixels, data: new Uint8Array(1) }, pixels),
        (error) => error.name === 'RangeError'
      )
      assert.throws(
        () => implementation.ssim(pixels, pixels, { ssim: 'constructor' }),
        (error) => error.name === 'TypeError'
      )
    }
    // Check the fixed overflow case against its closed-form SSIM, not the buggy baseline.
    const c1 = (0.01 * 255) ** 2
    const constantExpected = (2 * 255 * 128 + c1) / (255 ** 2 + 128 ** 2 + c1)
    for (const size of [181, 182, 256]) {
      const a = {
        width: size,
        height: size,
        data: new Uint8Array(size * size * 4).fill(255),
      }
      const b = { ...a, data: new Uint8Array(size * size * 4).fill(128) }
      for (const implementation of implementations) {
        const result = implementation.ssim(a, b, {
          map: true,
          windowSize: size,
          downsample: false,
        })
        assert(Math.abs(result.mssim - constantExpected) < 1e-12)
        assert.equal(result.ssim_map.data.length, 1)
        assert(Math.abs(result.ssim_map.data[0] - constantExpected) < 1e-12)
      }
    }
    // Exercise resolution from a consumer, including native Node ESM by package name.
    execFileSync(
      process.execPath,
      [
        '--input-type=module',
        '-e',
        "import ssim, { ssim as named } from 'ssim.js'; import {loadImage, compareImages} from 'ssim.js/browser'; if (ssim !== named || typeof loadImage !== 'function' || typeof compareImages !== 'function') process.exit(1)",
      ],
      { cwd: directory }
    )
    execFileSync(
      process.execPath,
      [
        '--input-type=module',
        '-e',
        "globalThis.WebAssembly = undefined; const {ssim} = await import('ssim.js'); const p={width:11,height:11,data:new Uint8Array(484).fill(255)}; if(ssim(p,p).mssim!==1) process.exit(1)",
      ],
      { cwd: directory }
    )
    // Run the actual README quick start from an installed consumer, so its
    // package-name import and documented score/map dimensions stay executable.
    const readme = readFileSync(join(root, 'README.md'), 'utf8').replace(
      /\r\n/g,
      '\n'
    )
    const quickStart = readme
      .split('## Quick start\n')[1]
      ?.split('\n## ')[0]
      ?.match(/```js\n([\s\S]*?)```/)?.[1]
    assert(quickStart, 'README quick start must contain runnable JavaScript')
    const quickStartOutput = execFileSync(
      process.execPath,
      ['--input-type=module', '-e', quickStart],
      { cwd: directory, encoding: 'utf8' }
    )
    assert.deepEqual(quickStartOutput.trim().split(/\r?\n/), ['1'])
    const esmConsumer = join(directory, 'consumer.mts')
    const cjsConsumer = join(directory, 'consumer.cts')
    writeFileSync(
      esmConsumer,
      "import ssim, { ssim as named, type ImageData } from 'ssim.js'; const fn: typeof named = ssim; const image: ImageData = { width: 16, height: 16, data: new Uint8Array(1024) }; fn(image, image, {ssim: 'gaussian'}); const mapped = fn(image, image, {map:true}); mapped.ssim_map.data[0]; const score = fn(image, image);\n// @ts-expect-error score-only calls cannot assume a map\nscore.ssim_map.data[0];\n// @ts-expect-error removed algorithm\nconst removed: import('ssim.js').Options['ssim'] = 'fast';\n// @ts-expect-error removed algorithm\nconst removedOriginal: import('ssim.js').Options['ssim'] = 'original';\n// @ts-expect-error removed algorithm\nconst removedBlocks: import('ssim.js').Options['ssim'] = 'bezkrovny';"
    )
    writeFileSync(
      cjsConsumer,
      "import api = require('ssim.js'); api.ssim({ width: 16, height: 16, data: new Uint8ClampedArray(1024) }, { width: 16, height: 16, data: new Uint8ClampedArray(1024) })"
    )
    execFileSync(
      process.execPath,
      [
        require.resolve('typescript/bin/tsc'),
        '--noEmit',
        '--strict',
        '--module',
        'nodenext',
        '--target',
        'es2022',
        esmConsumer,
        cjsConsumer,
      ],
      { cwd: directory, stdio: 'pipe' }
    )
    console.log(
      `Packed package: ${cases} legacy numerical cases plus 3 author-profile configurations across ${implementations.length} entry points; literal README quick start passed`
    )
  } finally {
    rmSync(directory, { recursive: true, force: true })
  }
}
main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
