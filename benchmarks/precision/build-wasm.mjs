import { execFileSync } from 'node:child_process'
import { mkdir, writeFile, readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { resolve } from 'node:path'
const compiler = process.env.SSIM_CLANG || '/tmp/ssim-llvm19/usr/bin/clang-19',
  linker = process.env.SSIM_WASM_LD || '/tmp/ssim-llvm19/usr/bin/wasm-ld-19'
await mkdir('benchmarks/precision/generated', { recursive: true })
const builds = []
for (const [id, precision, lanes] of [
  ['scalar64', 64, 1],
  ['simd64', 64, 2],
  ['simd32', 32, 4],
  ['cached64', 64, 2],
]) {
  const file = `benchmarks/precision/generated/${id}.wasm`,
    args = [
      '--target=wasm32',
      '-O3',
      '-nostdlib',
      '-ffp-contract=off',
      `-DPRECISION=${precision}`,
      `-DLANES=${lanes}`,
      `-fuse-ld=${linker}`,
      '-Wl,--no-entry',
      '-Wl,--export=compare',
      '-Wl,--export=__heap_base',
      '-Wl,--export-memory',
      '-Wl,--initial-memory=131072',
      '-Wl,--max-memory=536870912',
    ]
  if (lanes > 1) args.push('-msimd128')
  else args.push('-fno-vectorize', '-fno-slp-vectorize')
  if (id === 'cached64') args.push('-Wl,--export=initReference')
  args.push(
    resolve(
      id === 'cached64'
        ? 'benchmarks/precision/cache.c'
        : 'benchmarks/precision/gaussian.c'
    ),
    '-o',
    resolve(file)
  )
  execFileSync(compiler, args, {
    env: {
      ...process.env,
      LD_LIBRARY_PATH: '/tmp/ssim-llvm19/usr/lib/x86_64-linux-gnu',
    },
    stdio: 'inherit',
  })
  const bytes = await readFile(file)
  builds.push({
    id,
    precision,
    lanes,
    args,
    bytes: bytes.length,
    sha256: createHash('sha256').update(bytes).digest('hex'),
  })
}
await writeFile(
  'benchmarks/precision/generated/build.json',
  JSON.stringify(
    {
      compiler: execFileSync(compiler, ['--version'], {
        env: {
          ...process.env,
          LD_LIBRARY_PATH: '/tmp/ssim-llvm19/usr/lib/x86_64-linux-gnu',
        },
        encoding: 'utf8',
      }),
      sourceSha256: createHash('sha256')
        .update(await readFile('benchmarks/precision/gaussian.c'))
        .digest('hex'),
      builds,
    },
    null,
    2
  ) + '\n'
)
console.log(builds.map((b) => [b.id, b.bytes]))
