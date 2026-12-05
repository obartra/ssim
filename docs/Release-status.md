# Release status — 2026-12-05

The repository is unarchived and the modernization patches are merged in
[PR #332](https://github.com/obartra/ssim/pull/332). The breaking release is
**ssim.js@5.0.0**: npm already contains historical 4.0.0 and 4.0.1 releases from
2019, so the v4 name used in the original handoff could not be reused.

The [5.0.0 release](https://github.com/obartra/ssim/releases/tag/v5.0.0) is built
from commit `62c9ba53e73a9fd95af8e9b57851817523c31654`.
All nine [hosted CI jobs](https://github.com/obartra/ssim/actions/runs/47543637492)
passed, including Node 22/24/26, Windows/macOS, Chromium/Firefox/WebKit, actual
Safari, the demo and compatibility corpus. The separate
[release workflow](https://github.com/obartra/ssim/actions/runs/47543656257)
also passed its full 1,201-pair corpus and all 1,167 author-reference scores,
then published 5.0.0 to npm with provenance and the `latest` tag. Registry
readback confirms `latest: 5.0.0`. A fresh registry install passed ESM, CommonJS,
browser-entry, score-only and optional-map checks; the installed core SHA-256
matches the validated build (`89e08cd7153cbffc036cd528a4a8535b927d320202352c978764859513fb148f`).

Local Node 24 verification passes lint, build, typecheck, documentation, 121 tests,
100% core coverage, installed package checks, and 12 Chromium/Firefox/WebKit checks.
The demo worker passes after fixing its test startup race. The root dependency
audit is clean. npm trusted publishing is configured for `obartra/ssim`,
`release.yml`, and the `npm` environment, restricted to `master`.

The legacy CLA service still does not post its required status. The owner approved
an override for this release; the CLA requirement remains enabled for future
contributions and its signing integration still needs repair.

The dated notes below preserve the original handoff evidence and access limitations;
they are not a statement of current repository settings.

## Handoff status — 2026-11-29

Version 4 is **ssim.js@4.0.0**. Source, wiki,
package and review artifacts are local; no push, unarchive, remote wiki update,
CLA activation or publication has been performed. The last checked registry
`latest` is 3.5.0. This page records the review date, not a live service-status feed.

## Current version-4 behavior

The default is now the author-reference Gaussian mean score; `{ map: true }` opts into the local map. Explicit Weber retains
previous default behavior; legacy kernels remain unchanged. The optional browser
entry loads URLs/File/Blob/images with zero runtime dependencies. The local static
demo includes Einstein/custom images, maps, isolated worker benchmarks, raw exports
and pinned browser comparators. Core ESM is 4.91 KiB gzip (11.70 KiB minified); the consumer tarball is about 93 KiB with development documentation and comparators excluded.

## Current local evidence

- 121 full native tests; 115 unit cases on Node 24 for the current build, with 100% native
  line/branch/function coverage.
- 144 legacy compatibility configurations plus three author-profile configurations
  across five packed entry points, including declaration consumers.
- All 1,167 published LIVE/IVC score comparisons pass in the recorded reference run;
  the author Gaussian profile also reproduces both published subjective correlations.
- Current-bundle legacy compatibility passes 269 stratified pairs. The retained
  earlier full-index run covers 1,201 pairs and 573,596,420 map values.
- Twelve Chromium/Firefox/WebKit core, guide and image-loader checks pass.
- Chromium/Firefox/WebKit library checks and current/previous vendor Chrome,
  Edge and Firefox builds have earlier-bundle evidence; native WebDriver has 37 cases per build for that earlier bundle. Current-versus-historical fingerprints are recorded explicitly.
- Workflow syntax, release guards, raw-evidence checks and local package inspection pass.

[Reference fidelity](Reference-fidelity.md), [Validation](Validation.md) and
[browser evidence](browser-results.json) define the exact scopes. WebKit is not
actual Safari. Hosted CI, Windows/macOS runtime jobs and actual Safari have not
run remotely here.

## External release steps

| Step                                                 | Observed blocker / unverified state                                                                                                                      | Required continuation                                                                     |
| ---------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Unarchive, push/PR, hosted CI and remote wiki update | Archived repository; integration unarchive PATCH returned HTTP 403 `Resource not accessible by integration`                                              | Owner restores administration access, unarchives, then submits the reviewed local work    |
| Protected npm environment                            | Proposed policy remains unapplied after automatic approval review rejected persistent controls allowing self-review without approval of the exact policy | Approve/revise the template: `master` only, reviewer `obartra`, self-review allowed       |
| CLA merge enforcement                                | Existing signing evidence retained; hosted App signing test and repository enforcement are unverified                                                    | Owner verifies unsigned→signed flow and applies the separate App-bound ruleset            |
| Prerelease publication                               | Local `npm whoami` returned `ENEEDAUTH`; trusted publisher not configured here                                                                           | Configure documented npm/GitHub controls and verify hosted gates before publishing `next` |
| Actual Safari / hosted platforms                     | Linux executor; prepared hosted jobs have not run                                                                                                        | Run the macOS Safari and Windows/macOS package jobs after upstream activation             |

See [Release](Release.md), [Contributors](Contributors.md) and
[Setup access](Setup-access.md) for the prepared commands and configuration.
No credentials or contributor signatures are supplied by these docs.

Earlier milestone counts and access observations remain in
[the dated completion log](Completion.md). Helper retirement changed test counts;
older figures are not the current release status.
