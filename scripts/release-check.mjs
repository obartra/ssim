/** Pure local guards for the manually dispatched release workflow. Does not publish. */
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export function validateRelease({
  expectedVersion,
  tag,
  manifest,
  npmVersion,
}) {
  if (!expectedVersion || expectedVersion !== manifest.version)
    throw new Error(
      'Release version must exactly match the committed package.json version'
    )
  if (manifest.name !== 'ssim.js' || manifest.private)
    throw new Error('Expected the public ssim.js package')
  if (!['next', 'latest'].includes(tag))
    throw new Error('Release tag must be next or latest')
  if (tag === 'latest' && manifest.version.includes('-'))
    throw new Error('Prerelease versions cannot be published to latest')
  const match = /^(\d+)\.(\d+)\.(\d+)/.exec(npmVersion || '')
  if (
    !match ||
    Number(match[1]) < 11 ||
    (Number(match[1]) === 11 &&
      (Number(match[2]) < 5 ||
        (Number(match[2]) === 5 && Number(match[3]) < 1)))
  )
    throw new Error('Trusted publishing requires npm >=11.5.1')
  return { version: manifest.version, tag }
}
if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  try {
    const manifest = JSON.parse(
      await readFile(new URL('../package.json', import.meta.url), 'utf8')
    )
    const result = validateRelease({
      expectedVersion: process.env.RELEASE_VERSION,
      tag: process.env.RELEASE_TAG,
      manifest,
      npmVersion: /npm\/([^ ]+)/.exec(
        process.env.npm_config_user_agent || ''
      )?.[1],
    })
    console.log(
      `Validated local release candidate ${result.version} (${result.tag}); no publication performed`
    )
  } catch (error) {
    console.error(error.message)
    process.exitCode = 1
  }
}
