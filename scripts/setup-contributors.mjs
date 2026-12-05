/** Local plan by default. Remote writes require the explicit `apply --pr NUMBER` command. */
import { execFileSync } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export function validatePolicy(policy, ruleset, agreement) {
  if (
    policy.repository !== 'obartra/ssim' ||
    policy.provider !== 'cla-assistant' ||
    policy.integrationId !== 128106 ||
    policy.statusContext !== 'license/cla'
  )
    throw new Error('Unexpected repository or CLA provider')
  if (
    createHash('sha256').update(agreement).digest('hex') !==
    policy.agreementSha256
  )
    throw new Error(
      'CLA.md differs from the recorded agreement; review terms and version before changing policy'
    )
  if (
    !/^[a-f0-9]{40}$/.test(policy.agreementRevision) ||
    policy.agreementUrl !==
      'https://gist.github.com/obartra/f50bd42db03c3f0b1d1f99faeb78c0f6' ||
    policy.signingUrl !== 'https://cla-assistant.io/obartra/ssim'
  )
    throw new Error('Unexpected agreement source or signing URL')
  const required = ruleset.rules?.find(
    (rule) => rule.type === 'required_status_checks'
  )?.parameters
  if (
    ruleset.name !== policy.rulesetName ||
    ruleset.target !== 'branch' ||
    ruleset.enforcement !== 'active' ||
    ruleset.bypass_actors?.length !== 0 ||
    JSON.stringify(ruleset.conditions) !==
      JSON.stringify({
        ref_name: { include: ['~DEFAULT_BRANCH'], exclude: [] },
      }) ||
    !ruleset.rules.some((rule) => rule.type === 'pull_request') ||
    required?.required_status_checks?.length !== 1 ||
    required.required_status_checks[0].context !== policy.statusContext ||
    required.required_status_checks[0].integration_id !== policy.integrationId
  )
    throw new Error(
      'Ruleset must require pull requests and the CLA App status on the default branch without bypasses'
    )
  return ruleset
}

// Fixed executable + argument arrays: no shell evaluation of PR/repository metadata.
function githubRequest(method, path, body) {
  const args = [
    'api',
    '--method',
    method,
    path,
    '-H',
    'Accept: application/vnd.github+json',
    '-H',
    'X-GitHub-Api-Version: 2022-11-28',
  ]
  if (body !== undefined) args.push('--input', '-')
  return JSON.parse(
    execFileSync('gh', args, {
      encoding: 'utf8',
      input: body === undefined ? undefined : JSON.stringify(body),
      stdio: ['pipe', 'pipe', 'pipe'],
    })
  )
}

async function pages(request, path) {
  const items = []
  for (let page = 1; ; page++) {
    const batch = await request(
      'GET',
      `${path}${path.includes('?') ? '&' : '?'}per_page=100&page=${page}`
    )
    if (!Array.isArray(batch)) throw new Error('Expected a GitHub API list')
    items.push(...batch)
    if (batch.length < 100) return items
  }
}

/** @param {{command?: string, pr?: number, policy: any, ruleset: any, agreement: string, request?: (method: string, path: string, body?: unknown) => any}} options */
export async function setupContributors({
  command = 'plan',
  pr,
  policy,
  ruleset,
  agreement,
  request = githubRequest,
}) {
  validatePolicy(policy, ruleset, agreement)
  if (!['plan', 'verify', 'apply'].includes(command))
    throw new Error('Use plan, verify --pr NUMBER, or apply --pr NUMBER')
  if (command === 'plan')
    return {
      mode: 'local-plan',
      signingUrl: policy.signingUrl,
      agreementUrl: policy.agreementUrl,
      ruleset,
    }
  if (!Number.isSafeInteger(pr) || pr <= 0)
    throw new Error(
      'verify/apply requires --pr NUMBER for a signed integration test PR'
    )
  const base = `/repos/${policy.repository}`
  const repo = await request('GET', base)
  if (repo.full_name !== policy.repository)
    throw new Error('Repository identity mismatch')
  if (repo.archived)
    throw new Error(
      'Repository is archived; restore maintenance before activating contributor checks'
    )
  const app = await request('GET', '/apps/cla-assistant')
  if (app.id !== policy.integrationId || app.slug !== policy.provider)
    throw new Error('CLA App identity mismatch')
  const gist = await request('GET', '/gists/f50bd42db03c3f0b1d1f99faeb78c0f6')
  if (
    gist.owner?.login !== 'obartra' ||
    gist.history?.[0]?.version !== policy.agreementRevision ||
    typeof gist.files?.SSIM_CLA?.content !== 'string' ||
    createHash('sha256').update(gist.files.SSIM_CLA.content).digest('hex') !==
      policy.agreementSha256
  )
    throw new Error(
      'The hosted agreement changed; review its terms and update the recorded policy before activation'
    )
  const pull = await request('GET', `${base}/pulls/${pr}`)
  if (
    pull.base?.repo?.full_name !== policy.repository ||
    pull.base.ref !== repo.default_branch ||
    pull.state !== 'open' ||
    !/^[a-f0-9]{40}$/.test(pull.head?.sha)
  )
    throw new Error(
      'Use an open integration test PR targeting this repository’s default branch'
    )
  const statuses = await pages(
    request,
    `${base}/commits/${pull.head.sha}/statuses`
  )
  // GitHub returns newest statuses first. Never fall back to an older success.
  const status = statuses.find((item) => item.context === policy.statusContext)
  const signing = new URL(policy.signingUrl)
  let target
  try {
    target = new URL(status?.target_url)
  } catch {
    /* rejected below */
  }
  if (
    status?.state !== 'success' ||
    status.creator?.login !== 'cla-assistant[bot]' ||
    target?.origin !== signing.origin ||
    target.pathname !== signing.pathname
  )
    throw new Error(
      'The latest CLA status must succeed from cla-assistant[bot]; install/link the hosted App and sign the test PR first'
    )
  const existing = (await pages(request, `${base}/rulesets`)).filter(
    (item) => item.name === ruleset.name
  )
  if (existing.length > 1)
    throw new Error('Multiple CLA rulesets found; review them before applying')
  if (
    existing[0] &&
    (existing[0].source_type !== 'Repository' ||
      existing[0].source !== policy.repository)
  )
    throw new Error('Refusing to replace an inherited ruleset')
  const id = existing[0]?.id
  if (id !== undefined && (!Number.isSafeInteger(id) || id <= 0))
    throw new Error('Invalid existing ruleset ID')
  const method = id === undefined ? 'POST' : 'PUT'
  const path = `${base}/rulesets${id === undefined ? '' : `/${id}`}`
  if (command === 'verify')
    return { mode: 'verified-no-writes', pr, method, path, ruleset }
  const result = await request(method, path, ruleset)
  return { mode: 'applied', id: result.id, url: result._links?.html?.href }
}

export async function main(argv = process.argv.slice(2)) {
  const [command = 'plan', flag, value, ...extra] = argv
  if (
    extra.length ||
    (flag !== undefined && flag !== '--pr') ||
    (flag === '--pr' && !/^[1-9]\d*$/.test(value || ''))
  )
    throw new Error(
      'Usage: npm run contributors -- [plan | verify --pr NUMBER | apply --pr NUMBER]'
    )
  const [policy, ruleset, agreement] = await Promise.all([
    readFile(
      new URL('../.github/cla-policy.json', import.meta.url),
      'utf8'
    ).then(JSON.parse),
    readFile(
      new URL(
        '../.github/rulesets/contributor-agreement.json',
        import.meta.url
      ),
      'utf8'
    ).then(JSON.parse),
    readFile(new URL('../CLA.md', import.meta.url), 'utf8'),
  ])
  console.log(
    JSON.stringify(
      await setupContributors({
        command,
        pr: value === undefined ? undefined : Number(value),
        policy,
        ruleset,
        agreement,
      }),
      null,
      2
    )
  )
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
