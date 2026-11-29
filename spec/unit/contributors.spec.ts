import { it } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import {
  setupContributors,
  validatePolicy,
} from '../../scripts/setup-contributors.mjs'

const policy = JSON.parse(
  await readFile(
    new URL('../../.github/cla-policy.json', import.meta.url),
    'utf8'
  )
)
const ruleset = JSON.parse(
  await readFile(
    new URL(
      '../../.github/rulesets/contributor-agreement.json',
      import.meta.url
    ),
    'utf8'
  )
)
const agreement = await readFile(
  new URL('../../CLA.md', import.meta.url),
  'utf8'
)
const base = '/repos/obartra/ssim'
const sha = 'a'.repeat(40)
function fixtures() {
  return {
    repo: {
      full_name: 'obartra/ssim',
      archived: false,
      default_branch: 'master',
    },
    app: { id: 128106, slug: 'cla-assistant' },
    gist: {
      owner: { login: 'obartra' },
      history: [{ version: policy.agreementRevision }],
      files: { SSIM_CLA: { content: agreement } },
    },
    pull: {
      base: { ref: 'master', repo: { full_name: 'obartra/ssim' } },
      state: 'open',
      head: { sha },
    },
    statuses: [
      {
        context: 'license/cla',
        state: 'success',
        creator: { login: 'cla-assistant[bot]' },
        target_url: policy.signingUrl + '?pullRequest=1',
      },
    ],
    rulesets: [] as any[],
  }
}
function api(f = fixtures()) {
  const writes: any[] = []
  return {
    writes,
    async request(method: string, path: string, body?: unknown): Promise<any> {
      if (method !== 'GET') {
        writes.push({ method, path, body })
        return { id: 7 }
      }
      if (path === base) return f.repo
      if (path === '/apps/cla-assistant') return f.app
      if (path === '/gists/f50bd42db03c3f0b1d1f99faeb78c0f6') return f.gist
      if (path === `${base}/pulls/1`) return f.pull
      if (path.startsWith(`${base}/commits/${sha}/statuses?`)) return f.statuses
      if (path.startsWith(`${base}/rulesets?`)) return f.rulesets
      throw new Error(`Unexpected API request ${method} ${path}`)
    },
  }
}

it('retains the historical agreement and makes the default plan entirely local', async () => {
  const result = await setupContributors({
    policy,
    ruleset,
    agreement,
    request() {
      throw new Error('Network must not be used')
    },
  })
  assert.equal(result.mode, 'local-plan')
  assert.throws(
    () => validatePolicy(policy, ruleset, agreement + 'changed'),
    /differs/
  )
  assert.throws(
    () =>
      validatePolicy(
        policy,
        { ...ruleset, bypass_actors: [{ actor_id: 1 }] },
        agreement
      ),
    /without bypasses/
  )
  assert.throws(
    () => validatePolicy({ ...policy, integrationId: 1 }, ruleset, agreement),
    /provider/
  )
})
it('verifies without writes and applies only the separate CLA ruleset', async () => {
  const a = api()
  const options = { policy, ruleset, agreement, pr: 1, request: a.request }
  const verified = await setupContributors({ ...options, command: 'verify' })
  assert.equal(verified.mode, 'verified-no-writes')
  assert.deepEqual(a.writes, [])
  await setupContributors({ ...options, command: 'apply' })
  assert.deepEqual(a.writes, [
    { method: 'POST', path: `${base}/rulesets`, body: ruleset },
  ])
  const f = fixtures()
  f.rulesets = [
    { id: 9, name: 'Other protections' },
    {
      id: 7,
      name: ruleset.name,
      source_type: 'Repository',
      source: policy.repository,
    },
  ]
  const b = api(f)
  await setupContributors({ ...options, command: 'apply', request: b.request })
  assert.deepEqual(b.writes, [
    { method: 'PUT', path: `${base}/rulesets/7`, body: ruleset },
  ])
})
it('refuses activation for missing signatures, forged or stale statuses, archived repos, and inherited rules', async () => {
  const changes = [
    (f: any) => {
      f.repo.archived = true
    },
    (f: any) => {
      f.repo.full_name = 'someone/else'
    },
    (f: any) => {
      f.app.id = 1
    },
    (f: any) => {
      f.gist.files.SSIM_CLA.content += 'changed'
    },
    (f: any) => {
      f.gist.history[0].version = 'b'.repeat(40)
    },
    (f: any) => {
      f.pull.base.ref = 'other'
    },
    (f: any) => {
      f.statuses = []
    },
    (f: any) => {
      f.statuses[0].creator.login = 'contributor'
    },
    (f: any) => {
      f.statuses[0].target_url = 'https://example.com'
    },
    (f: any) => {
      f.statuses.unshift({ ...f.statuses[0], state: 'pending' })
    },
    (f: any) => {
      f.rulesets = [
        {
          id: 1,
          name: ruleset.name,
          source_type: 'Organization',
          source: 'obartra',
        },
      ]
    },
    (f: any) => {
      f.rulesets = [{ name: ruleset.name }, { name: ruleset.name }]
    },
  ]
  for (const change of changes) {
    const f = fixtures()
    change(f)
    const a = api(f)
    await assert.rejects(
      setupContributors({
        command: 'apply',
        pr: 1,
        policy,
        ruleset,
        agreement,
        request: a.request,
      })
    )
    assert.deepEqual(a.writes, [])
  }
  const a = api()
  await assert.rejects(
    setupContributors({
      command: 'apply',
      policy,
      ruleset,
      agreement,
      request: a.request,
    }),
    /--pr/
  )
  assert.deepEqual(a.writes, [])
})
