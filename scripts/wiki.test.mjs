import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { renderWiki, syncWiki } from './wiki.mjs'

test('local wiki rendering preserves code and resolves pages, anchors and balanced URLs', () => {
  const source =
    '[Guide](../Usage.md#results)\n![Figure](../assets/comparison.svg)\n[Paper](https://example.org/a_(b))\n```js\nconst example="[literal](../Usage.md)"\n```\n'
  const output = renderWiki(source, 'docs/wiki/Home.md')
  assert(
    output.includes('(https://github.com/obartra/ssim/wiki/Usage#results)')
  )
  assert(
    output.includes(
      '(https://raw.githubusercontent.com/obartra/ssim/master/docs/assets/comparison.svg)'
    )
  )
  assert(output.includes('(https://example.org/a_(b))'))
  assert.equal(
    renderWiki('`[inline](../Usage.md)`', 'docs/wiki/Home.md'),
    '`[inline](../Usage.md)`'
  )
  assert(output.includes('const example="[literal](../Usage.md)"'))
})
test('wiki synchronization detects drift and preserves unrelated local pages', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'ssim-wiki-review-'))
  try {
    const first = await syncWiki({ directory, write: true })
    assert.equal(first.pages, 21)
    assert.equal(first.changed.length, 21)
    await writeFile(
      join(directory, 'Personal-notes.md'),
      'Unrelated local notes\n'
    )
    const checked = await syncWiki({ directory })
    assert.deepEqual(checked.changed, [])
    assert.deepEqual(checked.unmanaged, ['Personal-notes.md'])
    await writeFile(join(directory, 'Usage.md'), 'stale guide\n')
    await assert.rejects(syncWiki({ directory }), /out of date.*Usage.md/)
    const updated = await syncWiki({ directory, write: true })
    assert.deepEqual(updated.changed, ['Usage.md'])
    assert.equal(
      await readFile(join(directory, 'Personal-notes.md'), 'utf8'),
      'Unrelated local notes\n'
    )
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
})
test('wiki writes cannot target the source checkout', async () => {
  await assert.rejects(
    syncWiki({
      directory: fileURLToPath(new URL('../docs/', import.meta.url)),
      write: true,
    }),
    /outside the source checkout/
  )
  assert.throws(
    () => renderWiki('[escape](../../../secrets.md)', 'docs/wiki/Home.md'),
    /leaves the repository/
  )
})
