# Releasing SSIM.js

The release version is `ssim.js@5.0.0`. The repository was unarchived on
2026-12-05. See [Release status](Release-status.md) for publication and verification status.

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
RELEASE_VERSION=5.0.0 RELEASE_TAG=latest npm run release:check
npm pack --dry-run
```

Before publication, update the README/wiki version notices for the actual release
channel, then run the local wiki checks. Do not invent an unpublished CDN URL;
verify any version-pinned public URL after the registry release exists.

Review the manifest/version, package contents, source maps, CJS/ESM declarations,
third-party notices, performance/validation reports, and migration notes before
committing a release version. Run the full checks in [Validation](Validation.md),
including hosted Node 22/24/26 and Windows/macOS CI and actual Safari validation.
Current and previous Chrome/Edge/Firefox vendor releases pass locally. Version 5 changes the default to author-reference Gaussian SSIM and returns a score
without a map unless `{ map: true }` is requested. It also changes validation,
platform/import support, and corrects Weber overflow. See [Migration](Migration.md).

Contributor acceptance also has a prepared, separate owner setup. Retain the
existing CLA and signatures, verify the hosted App signing flow, and enable its
required status rule as described in [Contributors](Contributors.md). No contributor
provider or repository settings have been changed remotely.

This branch contains no WASM implementation or native executable. Both were measured
and rejected for this release; the default remains synchronous, dependency-free JS.
The temporary Go compiler/probe and local browser libraries are not package artifacts.

## Release environment

The `npm` environment is restricted to the `master` branch. The release workflow
also checks that it is running on the default branch and requires an explicit
version and distribution tag. Configure npm trusted publishing for `obartra/ssim`,
workflow `release.yml`, environment `npm`, before dispatching it.

The optional reviewer template in `.github/release-environment.json` adds `obartra`
as a reviewer with self-review allowed. A required reviewer causes a dispatched
release to wait for approval in GitHub before its checks and publication run.
