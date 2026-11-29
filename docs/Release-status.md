# Release status — 2026-11-29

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
