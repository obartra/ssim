import { jsProfiles, options } from './profiles.mjs'
import { cachedComparator } from './cache.mjs'
import { cachedFilter } from './generated/cached.mjs'
import { createWasm } from './wasm.mjs'
import { getOptions } from '../../dist/index.mjs'
function validate(a, b) {
  getOptions()
  for (const image of [a, b]) {
    if (!image || typeof image !== 'object')
      throw new TypeError('Image must be an object')
    if (
      !Number.isSafeInteger(image.width) ||
      !Number.isSafeInteger(image.height) ||
      image.width <= 0 ||
      image.height <= 0 ||
      !Number.isSafeInteger(image.width * image.height * 4)
    )
      throw new RangeError('Invalid image dimensions')
    if (
      !ArrayBuffer.isView(image.data) ||
      !['[object Uint8Array]', '[object Uint8ClampedArray]'].includes(
        Object.prototype.toString.call(image.data)
      )
    )
      throw new TypeError('Invalid RGBA bytes')
    if (image.data.length !== image.width * image.height * 4)
      throw new RangeError('RGBA length mismatch')
  }
  if (a.width !== b.width || a.height !== b.height)
    throw new RangeError('Dimension mismatch')
  const f = Math.max(
    1,
    Math.round(Math.min(a.width, a.height) / options.maxSize)
  )
  if (Math.ceil(a.width / f) < 11 || Math.ceil(a.height / f) < 11)
    throw new RangeError('Window does not fit')
}
export function catalog(wasmBytes) {
  const profiles = [
    ...jsProfiles(),
    {
      id: 'cached-reference',
      contract: 'fixed reference, fresh map',
      make: (reference) => cachedComparator(reference, cachedFilter),
    },
    {
      id: 'cached-score',
      contract: 'fixed reference, score only',
      make: (reference) =>
        cachedComparator(reference, cachedFilter, { scoreOnly: true }),
    },
    ...[
      ['wasm-scalar64', 'scalar64', 64, false, false, false],
      ['wasm-simd64', 'simd64', 64, false, false, false],
      ['wasm-indexed64', 'simd64', 64, false, false, false, true],
      ['wasm-score64', 'simd64', 64, true, false, false],
      ['wasm-typed64', 'simd64', 64, false, false, true],
      ['wasm-resident64', 'simd64', 64, false, true, false],
      ['wasm-simd32', 'simd32', 32, false, false, false],
      ['wasm-score32', 'simd32', 32, true, false, false],
      ['wasm-cached64', 'cached64', 64, false, false, false],
      ['wasm-cached-indexed64', 'cached64', 64, false, false, false, true],
      ['wasm-cached-typed64', 'cached64', 64, false, false, true],
      ['wasm-cached-score64', 'cached64', 64, true, false, false],
    ].map(
      ([id, module, precision, scoreOnly, resident, typedMap, indexedMap]) => ({
        id,
        contract:
          (module === 'cached64' ? 'fixed reference, ' : '') +
          (resident
            ? 'resident WASM inputs, fresh map'
            : scoreOnly
              ? 'score only'
              : typedMap
                ? 'fresh Float64 map'
                : 'fresh numeric map'),
        make: async (reference) => {
          const wasm = await createWasm(wasmBytes[module], {
            precision,
            scoreOnly,
            resident,
            typedMap,
            indexedMap,
            cached: module === 'cached64',
          })
          if (module === 'cached64') wasm.loadReference(reference)
          const run = wasm.run
          run.initMs = wasm.initMs
          return run
        },
      })
    ),
  ]
  return profiles.map((profile) => ({
    ...profile,
    make: async (reference) => {
      const run = await profile.make(reference)
      if (profile.id === 'baseline') return run
      const wrapped = (a, b) => {
        validate(a, b)
        return run(a, b)
      }
      Object.assign(wrapped, run)
      return wrapped
    },
  }))
}
