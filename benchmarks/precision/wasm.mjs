import { weights } from './profiles.mjs'
const w = weights()
export async function createWasm(
  bytes,
  {
    precision = 64,
    scoreOnly = false,
    resident = false,
    typedMap = false,
    indexedMap = false,
    cached = false,
  } = {}
) {
  const start = performance.now(),
    { instance } = await WebAssembly.instantiate(bytes),
    e = instance.exports,
    initMs = performance.now() - start,
    Type = precision === 64 ? Float64Array : Float32Array,
    unit = Type.BYTES_PER_ELEMENT
  let width,
    height,
    args,
    outPtr,
    rgbaA,
    rgbaB,
    memory,
    views,
    residentReady = false,
    firstCallMs,
    referenceReady = false
  function allocate(a) {
    if (width === a.width && height === a.height) return
    width = a.width
    height = a.height
    residentReady = false
    referenceReady = false
    const factor = Math.max(1, Math.round(Math.min(width, height) / 256)),
      pw = Math.ceil(width / factor),
      ph = Math.ceil(height / factor),
      pixels = pw * ph,
      count = (pw - 10) * (ph - 10)
    let ptr = Number(e.__heap_base.value)
    const take = (n) => {
      const p = ptr
      ptr = (ptr + n + 15) & ~15
      return p
    }
    rgbaA = take(width * height * 4)
    rgbaB = take(width * height * 4)
    const pa = take(pixels * unit),
      pb = take(pixels * unit),
      rows = take(11 * 5 * (pw - 10) * unit)
    outPtr = take(count * unit)
    const wp = take(88),
      mean = cached ? take(count * unit) : 0,
      second = cached ? take(count * unit) : 0
    if (ptr > e.memory.buffer.byteLength)
      e.memory.grow(Math.ceil((ptr - e.memory.buffer.byteLength) / 65536))
    memory = e.memory.buffer
    views = {
      rgba: new Uint8Array(memory),
      out: new Type(memory, outPtr, count),
    }
    new Float64Array(memory, wp, 11).set(w)
    args = [
      rgbaA,
      rgbaB,
      pa,
      pb,
      rows,
      outPtr,
      wp,
      width,
      height,
      factor,
      scoreOnly ? 0 : 1,
      mean,
      second,
    ]
  }
  function loadReference(a) {
    allocate(a)
    views.rgba.set(a.data, rgbaA)
    e.initReference(
      rgbaA,
      args[2],
      args[4],
      args[11],
      args[12],
      args[6],
      width,
      height,
      args[9]
    )
    referenceReady = true
  }
  const run = (a, b) => {
    const start = performance.now()
    allocate(a)
    if (cached && !referenceReady) loadReference(a)
    if (!resident || !residentReady) {
      if (!cached) views.rgba.set(a.data, rgbaA)
      views.rgba.set(b.data, rgbaB)
      residentReady = true
    }
    const mssim = e.compare(...args)
    let data = scoreOnly
      ? undefined
      : typedMap
        ? views.out.slice()
        : indexedMap
          ? new Array(views.out.length)
          : Array.from(views.out)
    if (indexedMap && !scoreOnly)
      for (let i = 0; i < views.out.length; i++) data[i] = views.out[i]
    if (firstCallMs === undefined) firstCallMs = performance.now() - start
    const factor = args[9]
    return {
      mssim,
      ssim_map: {
        width: Math.ceil(width / factor) - 10,
        height: Math.ceil(height / factor) - 10,
        data,
      },
    }
  }
  run.reset = (a) => {
    residentReady = false
    if (cached) loadReference(a)
  }
  return {
    run,
    initMs,
    loadReference,
    get firstCallMs() {
      return firstCallMs
    },
    get memoryBytes() {
      return memory?.byteLength || e.memory.buffer.byteLength
    },
  }
}
