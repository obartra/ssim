# Local release readiness

The current candidate is `ssim.js@4.0.0-next.0`. Nothing has been pushed or published.
The repository was archived at the recorded review. Upstream changes require
owner activation; the integration returned HTTP 403 for unarchiving. Work currently
remains local. See [Release status](Release-status.md).

The normal CI workflow is read-only and cannot publish. A separate
`.github/workflows/release.yml` is prepared for explicit manual dispatch only.
It runs only from the default branch, checks an exact committed version, prevents prereleases going to `latest`, runs
all verification, and then publishes with provenance through npm trusted publishing.
No long-lived npm token is embedded or required by the workflow.

Before using the workflow, the package owner must configure the GitHub `npm`
environment with appropriate review/branch protections and configure npm's trusted
publisher for owner `obartra`, repository `ssim`, workflow `release.yml`, environment
`npm`, permitting direct `npm publish`. npm documents a minimum CLI version of
11.5.1 and Node 22.14 for trusted publishing; the local guard checks the CLI version.
See [npm trusted publishing](https://docs.npmjs.com/trusted-publishers/).

A pure local dry check performs no network operation or publication:

```sh
RELEASE_VERSION=4.0.0-next.0 RELEASE_TAG=next npm run release:check
npm pack --dry-run
```

Before publication, update the README/wiki version notices for the actual release
channel, then run the local wiki checks. Do not invent an unpublished CDN URL;
verify any version-pinned public URL after the registry release exists.

Review the manifest/version, package contents, source maps, CJS/ESM declarations,
third-party notices, performance/validation reports, and migration notes before
committing a release version. Run the full checks in [Validation](Validation.md),
including hosted Node 22/24/26 and Windows/macOS CI and actual Safari validation.
Current and previous Chrome/Edge/Firefox vendor releases pass locally. The proposed
4.x release preserves call/result/default behavior except for documented validation,
platform/import changes, and the independently verified Weber overflow correction.

Contributor acceptance also has a prepared, separate owner setup. Retain the
existing CLA and signatures, verify the hosted App signing flow, and enable its
required status rule as described in [Contributors](Contributors.md). No contributor
provider or repository settings have been changed remotely.

This branch contains no WASM implementation or native executable. Both were measured
and rejected for this release; the default remains synchronous, dependency-free JS.
The temporary Go compiler/probe and local browser libraries are not package artifacts.

## Protected environment template

`.github/release-environment.json` proposes the GitHub `npm` environment with
`obartra` (user ID 3877773) as its required reviewer. Self-review is permitted so the
single maintainer can approve a release they manually dispatched. A custom branch
policy in `.github/release-branch-policy.json` allows the `master` branch only; the
workflow independently requires the repository's default branch. No npm token is
stored in either file.

Automatic approval review rejected applying this policy without explicit owner
approval of those exact release controls. The files remain local templates. They
have not created or modified an environment. An owner can review/apply them through
the normal GitHub environment controls or authenticated administration API after
approving the policy. Existing GitHub Pages settings remain untouched.
