/** Actual Safari/Edge tests through their vendor W3C WebDriver; no runtime library dependency. */
import assert from 'node:assert/strict'
import { ssim as candidate } from '../dist/index.mjs'
import { spawn } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { parseArgs } from 'node:util'
import { setTimeout as delay } from 'node:timers/promises'

const require = createRequire(import.meta.url)
const legacy = require('ssim-legacy').ssim
const { values } = parseArgs({
  options: {
    browser: { type: 'string', default: 'safari' },
    driver: { type: 'string' },
    binary: { type: 'string' },
  },
})
assert(
  ['safari', 'MicrosoftEdge', 'firefox'].includes(values.browser),
  'Use safari, MicrosoftEdge, or firefox'
)
if (values.browser === 'safari')
  assert.equal(process.platform, 'darwin', 'Actual Safari requires macOS')
const driverPath =
  values.driver ||
  (values.browser === 'safari'
    ? '/usr/bin/safaridriver'
    : values.browser === 'firefox'
      ? 'geckodriver'
      : 'msedgedriver')
const reserved = [8000, 8001, 8080, 8081, 8082, 8083, 8085, 9222, 31460, 50002]
function port(value, fallback) {
  const number = value === undefined ? fallback : Number(value)
  assert(
    Number.isSafeInteger(number) &&
      number > 1024 &&
      number <= 65535 &&
      !reserved.includes(number),
    'Choose a non-reserved test port'
  )
  return number
}
const fixturePort = port(process.env.SSIM_FIXTURE_PORT, 47831)
const driverPort = port(process.env.SSIM_DRIVER_PORT, 47832)
assert.notEqual(fixturePort, driverPort)

function image(spec, offset) {
  const { width, height } = spec
  return {
    width,
    height,
    data: Uint8Array.from({ length: width * height * 4 }, (_, i) =>
      spec.constant
        ? offset
        : i % 4 === 3
          ? 255
          : (i * 31 + Math.floor(i / 17) + offset) % 256
    ),
  }
}
const cases = []
for (const ssim of ['weber', 'original', 'fast', 'bezkrovny'])
  for (const rgb2grayVersion of ['integer', 'original'])
    for (const downsample of [false, 'original'])
      for (const windowSize of [3, 11])
        cases.push({
          width: 32,
          height: 24,
          options: {
            ssim,
            rgb2grayVersion,
            downsample,
            windowSize,
            maxSize: 16,
          },
        })
cases.push({
  width: 32,
  height: 24,
  options: { ssim: 'gaussian', maxSize: 12 },
})
cases.push({
  width: 32,
  height: 24,
  options: { ssim: 'gaussian', windowSize: 2, downsample: false },
})
for (const size of [181, 182, 256])
  cases.push({
    width: size + 1,
    height: size + 1,
    constant: true,
    options: { ssim: 'weber', windowSize: size, downsample: false },
  })
const expected = cases.map((spec) => {
  if (spec.constant) {
    const c1 = (0.01 * 255) ** 2
    return {
      mssim: (2 * 255 * 128 + c1) / (255 ** 2 + 128 ** 2 + c1),
      ssim_map: {
        width: 2,
        height: 2,
        data: new Array(4).fill(
          (2 * 255 * 128 + c1) / (255 ** 2 + 128 ** 2 + c1)
        ),
      },
    }
  }
  const implementation = spec.options.ssim === 'gaussian' ? candidate : legacy
  return implementation(
    image(spec, 0),
    image(spec, 11),
    spec.options.ssim === 'gaussian'
      ? { ...spec.options, map: true }
      : spec.options
  )
})
const scriptBundle = await readFile(
  new URL('../dist/ssim.web.js', import.meta.url)
)
const esmBundle = await readFile(new URL('../dist/index.mjs', import.meta.url))
const resources = new Map([
  [
    '/',
    [
      'text/html',
      '<!doctype html><title>SSIM vendor browser test</title><script src="/ssim.web.js"></script>',
    ],
  ],
  ['/ssim.web.js', ['text/javascript', scriptBundle]],
  ['/index.mjs', ['text/javascript', esmBundle]],
])
const server = createServer((req, res) => {
  const resource = resources.get(req.url)
  res.writeHead(resource ? 200 : 404, {
    'Content-Type': resource?.[0] || 'text/plain',
  })
  res.end(resource?.[1] || 'Not found')
})
const endpoint = `http://127.0.0.1:${driverPort}`
let driver, sessionId, launchError
let driverLog = ''
async function command(method, path, body) {
  const response = await fetch(endpoint + path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(30000),
  })
  const result = await response.json()
  if (!response.ok || result.value?.error)
    throw new Error(
      `WebDriver ${method} ${path}: ${result.value?.message || response.status}`
    )
  return result.value
}
function closeServer() {
  server.closeAllConnections()
  return new Promise((resolve) => server.close(resolve))
}
try {
  await new Promise((resolve, reject) => {
    server.once('error', reject)
    server.listen(fixturePort, '127.0.0.1', resolve)
  })
  driver = spawn(driverPath, [`--port=${driverPort}`], {
    stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, MSEDGEDRIVER_TELEMETRY_OPTOUT: '1' },
  })
  driver.on('error', (error) => {
    launchError = error
  })
  for (const stream of [driver.stdout, driver.stderr])
    stream.on('data', (data) => {
      driverLog = (driverLog + data).slice(-4000)
    })
  let ready = false
  for (let attempt = 0; attempt < 50; attempt++) {
    if (launchError) throw launchError
    if (driver.exitCode !== null)
      throw new Error(`WebDriver exited before starting: ${driverLog}`)
    try {
      ready = (await command('GET', '/status')).ready === true
    } catch {
      /* driver may still be starting */
    }
    if (ready) break
    await delay(200)
  }
  assert(ready, `WebDriver did not become ready: ${driverLog}`)
  const capabilities = { browserName: values.browser }
  if (values.browser === 'MicrosoftEdge')
    capabilities['ms:edgeOptions'] = {
      ...(values.binary ? { binary: values.binary } : {}),
      args: ['--headless=new', '--no-sandbox', '--disable-dev-shm-usage'],
    }
  if (values.browser === 'firefox')
    capabilities['moz:firefoxOptions'] = {
      ...(values.binary ? { binary: values.binary } : {}),
      args: ['-headless'],
    }
  const session = await command('POST', '/session', {
    capabilities: { alwaysMatch: capabilities },
  })
  sessionId = session.sessionId
  assert(sessionId, 'WebDriver did not return a session ID')
  const path = `/session/${encodeURIComponent(sessionId)}`
  await command('POST', `${path}/timeouts`, { script: 30000, pageLoad: 30000 })
  await command('POST', `${path}/url`, {
    url: `http://127.0.0.1:${fixturePort}/`,
  })
  const actual = await command('POST', `${path}/execute/async`, {
    script: `const specs=arguments[0], done=arguments[arguments.length-1];
      const image=${image.toString()};
      import(new URL('/index.mjs',location.href).href).then(esm=>{
        const output=['esm','script'].map(format=>{
          const api=format==='esm'?esm:globalThis.ssim;
          const results=specs.map(spec=>api.ssim(image(spec,spec.constant?255:0),image(spec,spec.constant?128:11),{...spec.options,map:true}));
          const a=image({width:16,height:16},0), errors=[];
          for(const options of [{unknown:true},{windowSize:0}]){
            try{api.ssim(a,a,options);errors.push('no error')}catch(e){errors.push(e.name)}
          }
          return {format,results,errors,defaultMatches:api.default===api.ssim};
        });
        done({output,userAgent:navigator.userAgent});
      },error=>done({error:String(error)})).catch(error=>done({error:String(error)}));`,
    args: [cases],
  })
  assert(!actual.error, actual.error)
  for (const { format, results, errors, defaultMatches } of actual.output) {
    assert.equal(defaultMatches, true)
    assert.deepEqual(errors, ['TypeError', 'RangeError'])
    assert.equal(results.length, expected.length)
    for (let i = 0; i < expected.length; i++) {
      const a = results[i],
        b = expected[i],
        label = `${format} case ${i}`
      assert(
        Number.isFinite(a.mssim) && Math.abs(a.mssim - b.mssim) <= 1e-12,
        label
      )
      assert.equal(a.ssim_map.width, b.ssim_map.width, label)
      assert.equal(a.ssim_map.height, b.ssim_map.height, label)
      assert.equal(a.ssim_map.data.length, b.ssim_map.data.length, label)
      for (let j = 0; j < b.ssim_map.data.length; j++)
        assert(
          Number.isFinite(a.ssim_map.data[j]) &&
            Math.abs(a.ssim_map.data[j] - b.ssim_map.data[j]) <= 1e-12,
          `${label} pixel ${j}`
        )
    }
  }
  console.log(
    JSON.stringify(
      {
        browser: session.capabilities.browserName,
        version: session.capabilities.browserVersion,
        platform: session.capabilities.platformName,
        userAgent: actual.userAgent,
        casesPerBuild: cases.length,
        builds: ['esm', 'script'],
        largeWindowFormulaChecks: 3,
        status: 'passed',
      },
      null,
      2
    )
  )
} finally {
  if (sessionId)
    await command('DELETE', `/session/${encodeURIComponent(sessionId)}`).catch(
      () => {}
    )
  if (driver) driver.kill()
  if (server.listening) await closeServer()
}
