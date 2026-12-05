# Releasing SSIM.js

CI is read-only and cannot publish. Releases go through
`.github/workflows/release.yml`, which runs only when dispatched by hand from the
default branch. It checks that the requested version matches the committed one, refuses
to send a prerelease to `latest`, runs every gate in [Validation](Validation.md) and then
publishes with provenance through npm trusted publishing. No long-lived npm token exists.

## Before dispatching

1. Commit the version in `package.json` and its changelog entry.
2. Run the local dry check. It makes no network request and publishes nothing:

   ```sh
   RELEASE_VERSION=<version> RELEASE_TAG=latest npm run release:check
   npm pack --dry-run
   ```

3. Review the packed file list, source maps, type declarations and third-party notices.
4. Regenerate any report whose inputs changed: `npm run bundle:size`,
   `npm run benchmark:algorithms`, `npm run benchmark:libraries`.

## After publishing

The npm page shows the README from the published tarball, so README changes reach npm
only with a release. README images load from the `master` branch, so merge before
publishing.

## One-time setup

- The GitHub `npm` environment is restricted to `master`. The workflow also checks that
  it runs on the default branch and requires an explicit version and distribution tag.
- npm trusted publishing is configured for owner `obartra`, repository `ssim`, workflow
  `release.yml` and environment `npm`. It needs npm 11.5.1 or later and Node 22.14 or
  later; the local guard checks the CLI version. See
  [npm trusted publishing](https://docs.npmjs.com/trusted-publishers/).
- The optional reviewer template in `.github/release-environment.json` adds `obartra` as
  a reviewer with self-review allowed. With a required reviewer, a dispatched release
  waits for approval before its checks and publication run.
- Contributions need a signed agreement. See [Contributors](Contributors.md).
