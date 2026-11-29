# Local reimplementation completion checklist

Completed local milestone scope: no pushes, unarchive actions, npm publication, or remote wiki edits.
A ten-minute progress review checks this list and continues the first incomplete item.
The final release can be locally ready without changing the archived remote repository.

- [x] Current Node/evergreen build, dependencies, native Node TypeScript tests, and package contract.
- [x] Validated RGBA/options API and independently tested large-window overflow correction.
- [x] Modular preparation/result/validation pipeline with preserved public entry points and API.
- [x] Fused JavaScript Weber kernel with measured allocations/timing and full parity checks.
- [x] WASM and a local Go executable evaluated end to end; both removed/not shipped because measured speed did not justify them.
- [x] Chromium, Firefox, and WebKit plus current/previous Chrome, Edge, and Firefox vendor builds verified locally; actual Safari and hosted/platform CI remain release checks.
- [x] Remaining research/generation scripts replaced with supported reproducible commands or explicitly archived with working replacements.
- [x] README, wiki files, migration, numerical validation, performance, and completion/release docs aligned.
- [x] Clean installation, lint, build, source/test typechecks, full numerical tests, coverage, packed consumers, and available browsers pass.
- [x] Final local review artifacts refreshed, remaining external release steps documented, ten-minute automation disabled, goal completed.

## Checkpoint log

- 2026-11-28 20:29 UTC: Goal and ten-minute reviews enabled. Existing evidence: native Node suite 164 passed; native unit coverage 100% lines/branches/functions; minimum Node 22.14 unit cases pass; package/browsers pass for Chromium/Firefox. WebKit host libraries, legacy generation scripts, core allocation rewrite, and optional WASM remain.

- 2026-11-28 20:39 UTC: Modular preparation/result/validation is implemented. Fused JS keeps exact maps and cuts typed-buffer allocation estimates roughly in half. Local unscaled timings are about 4–5x faster than npm 3.5.0. An explicit in-process WASM implementation now builds from auditable WAT, matches JS in Node, and passes both ESM/CJS packed consumers plus Chromium/Firefox. No service or implicit network request is introduced. Remaining: measured WASM comparison, supported research CLI, release workflow/files, final full checks/docs.

- 2026-11-28 20:49 UTC: WASM was removed at the user's direction after its final end-to-end measurements did not beat JS meaningfully. A checksum-verified Go 1.27.4 temporary executable matched the maps but was slower including startup/transfer, so no binary is included. WebKit now passes using extracted /tmp libraries and an unmodified-runtime wrapper; system packages/vendor files remain unchanged. Research CLI and guarded manual OIDC workflow are written; final docs and full validation are next.

- 2026-11-28 20:59 UTC: Core implementation is finished. Full native suite: 170 passed; unit/native coverage: 100% lines/branches/functions; installed-tarball checks pass; all six Chromium/Firefox/WebKit checks pass. Final JS benchmark shows about 4–6x speedups, including default downsampling. Eleven direct dev dependencies remain; only TypeScript 6.0 (eslint-supported range) and Node 22 type definitions are intentionally behind latest major. Final packaging/runtime checks and local artifacts are in progress.

- 2026-11-28 final validation: clean installation/lint/build/typechecks and 170 full tests pass; 164 unit tests reach 100% native V8 lines/branches/functions and also pass on Node 22.14 and 26.13.1. Packed consumers and all six browser cases pass. The final research/release tool checks pass after strict metadata validation. Documentation and local wiki now reflect the finished implementation. No implementation blockers remain; hosted CI, real Safari/Edge, upstream unarchive, and publisher configuration remain explicitly external release work. Next: create review artifacts, disable periodic review, and close the local goal.

- 2026-11-28 21:07 UTC: Local checklist complete. Prepared `/workspace/ssim.js-4.0.0-next.0.tgz`, `/workspace/ssim-modernization.patch`, and `/workspace/ssim-wiki-refresh.patch`. Package contents inspected; expected builds/declarations/docs present and no WASM/Go shipping artifacts. Periodic review disabled successfully and the active local SSIM goal marked complete. No local implementation blockers or unfinished checklist items remain. External release steps are recorded in Release.md; no remote changes or publication occurred.

## Default-kernel and contributor-agreement follow-up

The completed modernization above is the baseline for this follow-up. Remote work
remains excluded; repository/App activation is prepared for the owner.

- [x] Confirm the default Weber contribution and historical signing evidence.
- [x] Preserve the original CLA text, gist revision, and content hash.
- [x] Prepare default-local setup tooling and an additive App-bound CLA ruleset.
- [x] Test local planning, guarded activation, and refusal of missing/forged/stale statuses.
- [x] Implement O(width) rolling moments and direct mathematical window regressions.
- [x] Record final timings, full tests/coverage, packed consumers, browser validation, and updated review artifacts.

Follow-up complete locally: 174 full native tests pass; 168 unit tests pass on
Node 22.14, 24.22.3, and 26.13.1; native unit coverage remains 100% for lines,
branches, and functions. All 144 packed compatibility configurations and all six
Chromium/Firefox/WebKit checks pass. Repeated isolated benchmark output is recorded
in `benchmarks/weber-rolling-node24.json`: about 6–7x faster than npm 3.5.0 across
four cases, with 15%/33% further improvements over the prefix candidate at unscaled
1024x768/1080p. Moment storage is O(width), 40,960 bytes at width 1024.

The original Dan Weber contribution and CLA Assistant confirmation are linked in
Contributors.md. CLA.md preserves the live gist revision verbatim and is excluded
from formatting; the setup tool verifies its hash, live source revision, provider,
and signed test PR before applying a separate App-bound merge rule. The default
plan is local, and all activation tests use fixtures. No remote activation was
attempted. The tarball/source/wiki patches are refreshed for this follow-up, and
`/workspace/ssim-prefix-baseline.mjs` preserves the previous benchmark candidate.
No unfinished local implementation items remain. App installation, real signing
flow and repository rule activation remain owner work under the local-only scope.
The completed goal's periodic automation remains disabled.

## Release follow-through — 2026-11-29

The user authorized the remaining upstream/release actions. Concrete status and
access/approval evidence are in [Release status](Release-status.md).

- [x] Review the release candidate and fix Windows npm subprocess portability.
- [x] Verify current/previous vendor Chrome, Edge, and Firefox builds.
- [x] Validate the new W3C suite with actual Edge/Firefox; prepare actual Safari CI.
- [x] Prepare Windows/macOS package CI and restrict publication to the default branch.
- [x] Validate workflows with actionlint; rerun native, coverage, package, and engine gates.
- [x] Prepare precise release-environment templates and review/submission artifacts.
- [ ] Unarchive repository and submit commits/PR/wiki changes (integration returns 403).
- [ ] Run hosted platform/Safari CI and the real hosted CLA signing/enforcement flow.
- [ ] Obtain explicit approval to apply the proposed npm environment policy (automatic review rejected the write).
- [ ] Configure npm trusted publishing and publish/verify the prerelease (no npm authentication here).

All available local checks pass: 174 full tests, 168 unit tests with 100% native
line/branch/function coverage, 144 packed compatibility configurations across five
entry points, six standard engine checks, and the documented vendor release checks.
No upstream mutation or publication succeeded. The release environment templates
remain unapplied after automatic approval review rejected their creation.

## README and comparison follow-up — 2026-11-29

- [x] Reorganize README around runnable quick start, file/browser use, score/map interpretation, and library choice.
- [x] Pin comparison libraries in an isolated private benchmark project; keep production dependencies at zero.
- [x] Measure three isolated rounds on seven hashed fixtures, consuming returned maps and validating related adapters.
- [x] Include native Rust, sparse-window SSIM, and pixel-count alternatives; bound all speed claims to measured workloads.
- [x] Generate the comparison report/SVG and guard report updates against quick/stale-build/stale-lock data.
- [x] Remove per-window Bezkrovny copies with exact score/map regressions and unchanged scientific fixtures.
- [x] Verify actual README examples, 175 full tests, 169 unit cases on Node 22/24/26, 100% native coverage, packed consumers, and browser engines.
- [x] Refresh local wiki/review/package artifacts. Remote release/approval blockers remain unchanged.

The final map-consuming comparison shows lower median latency than the tested
BlazeDiff JS dense-box path on all seven fixtures. Native Rust is faster on all
seven dense comparisons. Pixel counts and sparse-window scores remain different
workloads; there is no unqualified fastest-image-comparison claim. Raw samples,
exact package versions, source/input hashes, and hardware accompany the README.
