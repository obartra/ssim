import { readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { catalog } from './catalog.mjs'
export const root = new URL('../../', import.meta.url)
export const median = (values) => {
  const v = [...values].sort((a, b) => a - b)
  return (v[(v.length - 1) >> 1] + v[v.length >> 1]) / 2
}
export const sha = (bytes) => createHash('sha256').update(bytes).digest('hex')
export async function profiles() {
  const bytes = Object.fromEntries(
    await Promise.all(
      ['scalar64', 'simd64', 'simd32', 'cached64'].map(async (id) => [
        id,
        await readFile(new URL(`./generated/${id}.wasm`, import.meta.url)),
      ])
    )
  )
  return catalog(bytes)
}
export async function snapshot(driver) {
  if (
    driver &&
    sha(await readFile(new URL('dist/index.mjs', root))) !==
      'ed1d0fa354613564e2f71bb00cc13e1cb3dfc0517e3c6cda2bd59ae216bfcd4e'
  )
    throw new Error(
      'This frozen full-map study requires a built checkout of research/precision-study. The main API now defaults to score-only; do not label that different workload as the old baseline.'
    )
  const paths = [
    'dist/index.mjs',
    'spec/samples/reference/author-scores.json',
    'benchmarks/competitors/fixtures.mjs',
  ]
  const files = [
    'prepare.mjs',
    'profiles.mjs',
    'cache.mjs',
    'catalog.mjs',
    'wasm.mjs',
    'shared.mjs',
    'gaussian.c',
    'cache.c',
    'generate.mjs',
    'build-wasm.mjs',
    'generated/kernels.mjs',
    'generated/cached.mjs',
    'generated/build.json',
    ...['scalar64', 'simd64', 'simd32', 'cached64'].map(
      (id) => `generated/${id}.wasm`
    ),
  ]
  if (driver) files.push(driver)
  paths.push(...files.map((file) => 'benchmarks/precision/' + file))
  return Object.fromEntries(
    await Promise.all(
      paths
        .sort()
        .map(async (path) => [path, sha(await readFile(new URL(path, root)))])
    )
  )
}
export function probes() {
  const image = (width, height, pixel) => ({
    width,
    height,
    data: Uint8Array.from({ length: width * height * 4 }, (_, i) =>
      i % 4 === 3
        ? 255
        : pixel((i >> 2) % width, Math.floor((i >> 2) / width), i % 4)
    ),
  })
  const cases = []
  for (const size of [11, 12, 17, 32, 513])
    for (const kind of ['flat', 'almost-flat', 'checker', 'impulse']) {
      const a = image(size, size + 2, (x, y, c) =>
        kind === 'flat'
          ? 128
          : kind === 'almost-flat'
            ? 128 + ((x + y + c) % 13 === 0 ? 1 : 0)
            : kind === 'checker'
              ? (x + y) % 2
                ? 255
                : 0
              : x === size >> 1 && y === size >> 1
                ? 255
                : 0
      )
      const b = image(size, size + 2, (x, y, c) =>
        kind === 'flat'
          ? 129
          : kind === 'almost-flat'
            ? 128 + ((x + y + c + 1) % 13 === 0 ? 1 : 0)
            : kind === 'checker'
              ? (x + y) % 2
                ? 0
                : 255
              : x === (size >> 1) + 1 && y === size >> 1
                ? 255
                : 0
      )
      cases.push({ id: `${kind}-${size}`, a, b })
    }
  return cases
}
