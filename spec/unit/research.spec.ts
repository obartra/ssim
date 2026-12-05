import { it } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, mkdir, writeFile, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createCanvas } from 'canvas'
import {
  parseLiveCsv,
  convertLiveDirectory,
  scoreLiveRows,
  formatDat,
  main,
} from '../../scripts/research.mjs'

it('converts the historical four-column CSV without fabricating values', () => {
  assert.deepStrictEqual(parseLiveCsv('ref.bmp,img1,0.5,0.6\r\n\n', 'jpeg'), [
    {
      reference: 'ref.bmp',
      file: 'img1.bmp',
      mssim: 0.5,
      reportedMssim: 0.6,
      type: 'jpeg',
    },
  ])
  for (const csv of [
    'ref.bmp,img1,NaN,0.6',
    'ref.bmp,img1,,0.6',
    'ref.bmp,img1,0.5',
    '"ref.bmp",img1,0.5,0.6',
    '../ref.bmp,img1,0.5,0.6',
  ])
    assert.throws(() => parseLiveCsv(csv, 'jpeg'))
  assert.throws(() => parseLiveCsv('ref.bmp,img1,0.5,0.6', '../jpeg'))
})
it('supports a complete local CSV-to-report workflow with explicit destinations', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'ssim-research-'))
  try {
    for (const name of ['csv', 'refimgs', 'jpeg'])
      await mkdir(join(directory, name))
    await assert.rejects(
      convertLiveDirectory(join(directory, 'csv')),
      /No .csv/
    )
    await writeFile(
      join(directory, 'csv', 'jpeg.csv'),
      'ref.bmp,img1,0.5,0.6\n'
    )
    for (const [filename, value] of [
      ['refimgs/ref.bmp', 255],
      ['jpeg/img1.bmp', 128],
    ] as const) {
      const canvas = createCanvas(16, 16),
        context = canvas.getContext('2d')
      context.fillStyle = `rgb(${value},${value},${value})`
      context.fillRect(0, 0, 16, 16)
      await writeFile(join(directory, filename), canvas.toBuffer('image/png'))
    }
    const metadata = join(directory, 'metadata.json'),
      reportPath = join(directory, 'report.json')
    await main([
      'convert-live',
      '--input',
      join(directory, 'csv'),
      '--output',
      metadata,
    ])
    await main([
      'score-live',
      '--input',
      metadata,
      '--images',
      directory,
      '--algorithm',
      'weber',
      '--grayscale',
      'integer',
      '--output',
      reportPath,
      '--limit',
      '1',
    ])
    const report = JSON.parse(await readFile(reportPath, 'utf8'))
    const c1 = (0.01 * 255) ** 2,
      expected = (2 * 255 * 128 + c1) / (255 ** 2 + 128 ** 2 + c1)
    assert(Math.abs(report.results[0].mssim - expected) < 1e-12)
    assert.strictEqual(report.count, 1)
    assert.strictEqual(report.options.ssim, 'weber')
    assert.strictEqual(
      formatDat(report),
      `ref.bmp jpeg img1 0.5 0.6 ${Number(expected.toPrecision(5))}\n`
    )
    const rows = JSON.parse(await readFile(metadata, 'utf8'))
    for (const invalid of [null, false, '   ']) {
      await assert.rejects(
        scoreLiveRows([{ ...rows[0], mssim: invalid }], { images: directory }),
        /finite/
      )
    }
    await assert.rejects(
      scoreLiveRows(rows, { images: directory, limit: 0 }),
      /limit/
    )
    await assert.rejects(main(['convert-live']), /--input/)
    await assert.rejects(scoreLiveRows([], { images: directory }), /nonempty/)
    assert.throws(() => formatDat({ results: [{ mssim: 1 }] }), /reportedMssim/)
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
})
