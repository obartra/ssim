# Release follow-through status — 2026-11-29

The user authorized completing the remaining review, upstream activation, and release
work. This follows the completed local modernization; the earlier local-only milestone
records remain historical. The candidate is still `ssim.js@4.0.0-next.0`.

## Completed

- Reviewed the platform/API/numerical changes and prepared an updated candidate.
- Fixed Windows npm subprocess execution in the packed-consumer checker.
- Passed current/previous official Chrome, Edge, and Firefox checks, in addition to
  the standard Chromium/Firefox/WebKit suite. Raw vendor evidence is in
  [browser-results.json](browser-results.json).
- Added a dependency-free W3C WebDriver runner, validated with actual Edge/Firefox,
  plus prepared macOS Safari and Windows/macOS package CI jobs.
- Restricted manual npm publication to the repository's default branch.
- Validated workflow syntax with checksum-verified upstream actionlint 1.7.12.
- Prepared exact protected-environment/branch templates, existing-CLA setup tooling,
  local commits, tarball, patches, and a PR description for review/submission.

## Concrete blockers

| Step                                                        | Observed blocker                                                                                                                                               | Required continuation                                                                                                            |
| ----------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Unarchive, push branch, open PR, run hosted CI, update wiki | Repository is archived. The integration's unarchive PATCH returned HTTP 403 `Resource not accessible by integration`; the browser settings page is signed out. | Owner unarchives `obartra/ssim`; then submit the prepared commits and run CI.                                                    |
| Protect the npm release environment                         | Automatic approval review rejected applying persistent release controls permitting self-review without explicit approval of the precise policy.                | Approve/revise the local policy: only `master`, required reviewer `obartra`, self-review allowed. No environment write occurred. |
| Activate CLA merge enforcement                              | Existing hosted CLA linkage/signing evidence is retained, but a real App signing test PR and repository settings access are still required.                    | Enable/verify the CLA Assistant App and signed test flow, then run the guarded setup command.                                    |
| Publish prerelease                                          | `npm whoami` returned `ENEEDAUTH`. The registry's `latest` is 3.5.0; 4.0.0-next.0 is not published.                                                            | Configure the documented npm trusted publisher and protected GitHub environment; publish `next` only after verification.         |
| Actual Safari and Windows/macOS runtime evidence            | This executor is Linux; archived-repository CI cannot run the prepared platform jobs.                                                                          | Run the prepared hosted jobs after upstream activation; no passing result is claimed yet.                                        |

Nothing was pushed, merged, unarchived, or published. No signature was supplied on
any contributor's behalf. No GitHub environment/CLA settings were changed.

The later README/benchmark follow-up adds runnable usage examples, isolated pinned
comparisons, a generated chart, and exact Bezkrovny allocation improvements. Its
validation is 175 full tests, 169 unit cases with 100% native coverage, Node 22/24/26,
packed consumers, and browser engines. Remote blockers above remain unchanged.

The direct-moment/compact-plane follow-up passes 105 full tests and 99 unit cases
with 100% native coverage on the rebuilt candidate; Node 22/24/26, packed
consumers, and all available standard/vendor browser checks pass again. Unused
internal matrix helpers/tests are removed, and the full corpus/report work is
tracked in Completion.md. Access requirements and observed secret-name listing
403s are in [Setup access](Setup-access.md). Remote blockers remain unchanged.

The broader-library/all-mode follow-up passes 108 full tests and 102 unit cases
with 100% native line/branch/function coverage, Node 22/24/26, packed consumers,
and all available standard/vendor browser gates. Three-round Node, scientific,
and browser/Canvas tracks cover all modes; `fast` remains faster than `original`
in every matched case and is retained. See [All-mode optimization](All-mode-optimization.md).
No remote activation or publication was performed.

The author-reference follow-up adds `gaussian`, validated against all 1,167
published LIVE/IVC records within 7.25e-14, with matching published subjective
correlations. It passes 114 full tests and 108 unit cases with 100% native coverage,
packed profiles and available browsers. Defaults remain compatible; canonical
fidelity is explicit. [Reference fidelity](Reference-fidelity.md) records the
preexisting port discrepancies, correction, and comparison limits.
