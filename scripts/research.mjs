/** Local research commands. Inputs/outputs are explicit; golden fixtures are never implicit destinations. */
import { readFile, writeFile, readdir } from 'node:fs/promises'
import { resolve, join, basename } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { createCanvas, loadImage } from 'canvas'
import { ssim, getOptions } from '../dist/index.mjs'

function filename(value) {
  if (typeof value !== 'string' || !/^[a-z\d][a-z\d_.-]*$/i.test(value))
    throw new TypeError('Expected a plain dataset filename')
  return value
}
function distortion(value) {
  if (typeof value !== 'string' || !/^[a-z][a-z\d_-]*$/i.test(value))
    throw new TypeError('Expected a distortion directory name')
  return value
}
function finite(value, name) {
  if (
    (typeof value !== 'number' && typeof value !== 'string') ||
    (typeof value === 'string' && value.trim() === '') ||
    !Number.isFinite(Number(value))
  )
    throw new TypeError(`${name} must be finite`)
  return Number(value)
}
export function parseLiveCsv(text, type) {
  distortion(type)
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line, index) => {
      // Historical cell2csv.m output is an unquoted, four-column format.
      const fields = line.split(',').map((value) => value.trim())
      if (fields.length !== 4 || line.includes('"'))
        throw new TypeError(
          `CSV line ${index + 1}: expected four unquoted columns`
        )
      const [reference, file, mssim, reportedMssim] = fields
      return {
        reference: filename(reference),
        file: filename(/\.bmp$/i.test(file) ? file : `${file}.bmp`),
        mssim: finite(mssim, 'mssim'),
        reportedMssim: finite(reportedMssim, 'reportedMssim'),
        type,
      }
    })
}
export async function convertLiveDirectory(directory) {
  const names = (await readdir(directory))
    .filter((name) => name.endsWith('.csv'))
    .sort()
  if (!names.length) throw new Error('No .csv inputs found')
  const groups = await Promise.all(
    names.map(async (name) =>
      parseLiveCsv(
        await readFile(join(directory, name), 'utf8'),
        basename(name, '.csv')
      )
    )
  )
  return groups.flat()
}
async function pixels(path) {
  const image = await loadImage(path)
  const canvas = createCanvas(image.width, image.height)
  const context = canvas.getContext('2d')
  context.drawImage(image, 0, 0)
  return context.getImageData(0, 0, image.width, image.height)
}
/**
 * @param {Array<{reference:string,file:string,type:string,mssim:number|string,reportedMssim?:number|string}>} rows
 * @param {{images?:string,algorithm?:string,grayscale?:string,windowSize?:number,limit?:number}} [configuration]
 */
export async function scoreLiveRows(
  rows,
  {
    images,
    algorithm = 'original',
    grayscale = 'original',
    windowSize = 11,
    limit = rows.length,
  } = {}
) {
  if (!Array.isArray(rows) || !rows.length)
    throw new TypeError('Input must be a nonempty metadata array')
  if (!images) throw new TypeError('Provide an image dataset directory')
  if (!Number.isSafeInteger(limit) || limit <= 0)
    throw new RangeError('limit must be a positive safe integer')
  const options = getOptions({
    ssim: algorithm,
    rgb2grayVersion: grayscale,
    windowSize,
  })
  const references = new Map()
  const results = []
  for (const row of rows.slice(0, limit)) {
    const reference = filename(row.reference),
      file = filename(row.file),
      type = distortion(row.type)
    const referenceMssim = finite(row.mssim, 'reference mssim')
    if (!references.has(reference))
      references.set(
        reference,
        await pixels(join(images, 'refimgs', reference))
      )
    const result = ssim(
      references.get(reference),
      await pixels(join(images, type, file)),
      options
    )
    results.push({
      reference,
      file,
      type,
      referenceMssim,
      ...(row.reportedMssim === undefined
        ? {}
        : { reportedMssim: finite(row.reportedMssim, 'reportedMssim') }),
      mssim: result.mssim,
      performanceMs: result.performance,
    })
  }
  const manifest = JSON.parse(
    await readFile(new URL('../package.json', import.meta.url), 'utf8')
  )
  return {
    schemaVersion: 1,
    packageVersion: manifest.version,
    node: process.version,
    options,
    count: results.length,
    meanAbsoluteReferenceError:
      results.reduce(
        (sum, row) => sum + Math.abs(row.mssim - row.referenceMssim),
        0
      ) / results.length,
    results,
  }
}
export function formatDat(report) {
  return (
    report.results
      .map((row) => {
        if (row.reportedMssim === undefined)
          throw new TypeError(
            'DAT output requires reportedMssim from converted four-column CSV inputs'
          )
        return [
          row.reference,
          row.type,
          row.file.replace(/\.bmp$/i, ''),
          row.referenceMssim,
          row.reportedMssim,
          Number(row.mssim.toPrecision(5)),
        ].join(' ')
      })
      .join('\n') + '\n'
  )
}
export async function main(args = process.argv.slice(2)) {
  const { values, positionals } = parseArgs({
    args,
    allowPositionals: true,
    options: {
      input: { type: 'string' },
      output: { type: 'string' },
      images: { type: 'string' },
      algorithm: { type: 'string' },
      grayscale: { type: 'string' },
      'window-size': { type: 'string' },
      limit: { type: 'string' },
      format: { type: 'string' },
    },
  })
  if (!values.input || !values.output)
    throw new TypeError(
      'Use convert-live|score-live --input PATH --output PATH; score-live also needs --images PATH'
    )
  let output
  if (positionals[0] === 'convert-live')
    output =
      JSON.stringify(
        await convertLiveDirectory(resolve(values.input)),
        null,
        2
      ) + '\n'
  else if (positionals[0] === 'score-live') {
    const report = await scoreLiveRows(
      JSON.parse(await readFile(resolve(values.input), 'utf8')),
      {
        images: values.images && resolve(values.images),
        algorithm: values.algorithm,
        grayscale: values.grayscale,
        windowSize:
          values['window-size'] === undefined
            ? 11
            : Number(values['window-size']),
        ...(values.limit === undefined ? {} : { limit: Number(values.limit) }),
      }
    )
    if (!['json', 'dat'].includes(values.format || 'json'))
      throw new TypeError('format must be json or dat')
    output =
      values.format === 'dat'
        ? formatDat(report)
        : JSON.stringify(report, null, 2) + '\n'
  } else throw new TypeError('Expected convert-live or score-live')
  await writeFile(resolve(values.output), output)
}
if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  main().catch((error) => {
    console.error(error.message)
    process.exitCode = 1
  })
}
