import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, mkdir, writeFile, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { renderMigration, syncMigration } from './migration.mjs'

const changelog = `# Changelog

## 5.0.1 — 2026-12-05

### Changes

Removed old selections.

### Migration

Select Gaussian or Weber.

#### Example

\`\`\`js
ssim(a, b, { ssim: 'weber' })
// ## 9.0.0 — 2026-12-05
\`\`\`

### Evidence

Not upgrade instructions.

## 5.0.0 — 2026-12-05

### Migration

Pass map: true to request a map.
`

test('renders each release guidance once, with changelog anchors and nested examples', async () => {
  const output = await renderMigration(changelog, '5.0.1')
  assert(output.includes('(../CHANGELOG.md#501--2026-12-05)'))
  assert(output.includes('### Example'))
  assert(output.includes("ssim(a, b, { ssim: 'weber' })"))
  assert(output.includes('Pass map: true'))
  assert(!output.includes('Not upgrade instructions.'))
  assert(!output.includes('Removed old selections.'))
  assert.equal(output.split('Select Gaussian or Weber.').length, 2)
})

test('rejects undocumented releases, version drift and duplicate sections', async () => {
  await assert.rejects(renderMigration(changelog, '5.0.2'), /package.json/)
  await assert.rejects(
    renderMigration(changelog.replace('### Migration', '### Notes'), '5.0.1'),
    /exactly one/
  )
  await assert.rejects(
    renderMigration(
      changelog.replace('### Evidence', '### Migration'),
      '5.0.1'
    ),
    /exactly one/
  )
  await assert.rejects(
    renderMigration(
      changelog +
        '\n## 5.0.1 — 2026-12-05\n### Migration\nNo migration required.\n',
      '5.0.1'
    ),
    /Duplicate/
  )
  await assert.rejects(
    renderMigration(changelog.replace('5.0.1 — 2026-12-05', 'v5.0.1'), '5.0.1'),
    /Invalid changelog release/
  )
})

test('requires meaningful content, permits explicit no-action releases and Unreleased', async () => {
  for (const body of ['', '<!-- TODO -->', '#### TODO'])
    await assert.rejects(
      renderMigration(
        `## 5.0.1 — 2026-12-05\n### Migration\n${body}\n### Other\nUnrelated text.\n`,
        '5.0.1'
      ),
      /must not be empty/
    )
  const output = await renderMigration(
    '## Unreleased\n### Migration\nNo migration required.\n\n' + changelog,
    '5.0.1'
  )
  assert(output.includes('## Unreleased'))
  assert(output.includes('No migration required.'))
})

test('check fails after a changelog change or manual guide edit; sync repairs it', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'ssim-migration-'))
  try {
    await mkdir(join(directory, 'docs'))
    await writeFile(
      join(directory, 'package.json'),
      JSON.stringify({ version: '5.0.1' })
    )
    await writeFile(join(directory, 'CHANGELOG.md'), changelog)
    await syncMigration({ directory, write: true })
    await syncMigration({ directory })
    const guide = join(directory, 'docs/Migration.md')
    const original = await readFile(guide, 'utf8')
    await writeFile(
      join(directory, 'CHANGELOG.md'),
      changelog.replace(
        'Select Gaussian or Weber.',
        'Select Gaussian and recalibrate thresholds.'
      )
    )
    await assert.rejects(
      syncMigration({ directory }),
      /Migration guide is stale/
    )
    assert.equal(
      await readFile(guide, 'utf8'),
      original,
      'check must not silently regenerate stale content'
    )
    await syncMigration({ directory, write: true })
    await syncMigration({ directory })
    await writeFile(guide, 'Hand-edited and stale.\n')
    await assert.rejects(
      syncMigration({ directory }),
      /Migration guide is stale/
    )
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
})
