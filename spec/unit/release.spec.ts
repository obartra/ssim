import { it } from 'node:test'
import assert from 'node:assert/strict'
import { validateRelease } from '../../scripts/release-check.mjs'

it('checks the committed version, tag, package identity, and OIDC-capable npm', () => {
  const candidate = {
    expectedVersion: '4.0.0-next.0',
    tag: 'next',
    manifest: { name: 'ssim.js', version: '4.0.0-next.0' },
    npmVersion: '11.19.1',
  }
  assert.deepStrictEqual(validateRelease(candidate), {
    version: '4.0.0-next.0',
    tag: 'next',
  })
  assert.throws(
    () => validateRelease({ ...candidate, expectedVersion: '4.0.0' }),
    /exactly/
  )
  assert.throws(
    () =>
      validateRelease({
        ...candidate,
        manifest: { ...candidate.manifest, name: 'other' },
      }),
    /ssim.js/
  )
  assert.throws(
    () => validateRelease({ ...candidate, tag: 'latest' }),
    /Prerelease/
  )
  assert.throws(
    () => validateRelease({ ...candidate, tag: 'invalid' }),
    /next or latest/
  )
  for (const npmVersion of ['10.9.0', '11.4.2', '11.5.0', 'invalid'])
    assert.throws(() => validateRelease({ ...candidate, npmVersion }), /11.5.1/)
  assert.deepStrictEqual(
    validateRelease({
      ...candidate,
      expectedVersion: '4.0.0',
      tag: 'latest',
      manifest: { name: 'ssim.js', version: '4.0.0' },
      npmVersion: '12.0.0',
    }),
    { version: '4.0.0', tag: 'latest' }
  )
})
