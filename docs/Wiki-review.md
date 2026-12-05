# Wiki content review — 2026-11-29

This is a content and reproducibility audit of the **20 prepared local wiki pages**,
not a claim that remote publication or every live external service has been verified.
A read-only fetch confirmed that upstream HEAD still points to the audited
snapshot. The five original pages were read at wiki commit
`7bba898b4661a5c2788413fe7e8a12d1d38404d9` (2020-09-02). Earlier work refreshed
many guides but left contradictory historical claims and no durable source for
several wiki-only pages. That was not a complete editorial review.

## Findings corrected

- **Reference fidelity:** Results-Validation still suggested that the authors'
  code disagreed with their published results by about 1%. The full reproduction
  now succeeds. The current page identifies the historical port/recreation's
  preprocessing differences and withdraws the speculative explanation.
- **Version/API clarity:** the original Usage page mixed path-loading examples
  with the decoded-pixel API and linked to a missing CLI page. The original loader
  also contained a resize calculation that could reverse a rectangular aspect
  ratio. Current guides use decoded RGBA, preserve dimensions, separate optional
  loading from the library and distinguish stable 3.5.0 from unpublished 4.x.
- **Profiles and semantics:** the FAQ and validation lists missed canonical
  `gaussian`; global defaults were not clearly distinguished from profile defaults.
  New explanations cover mean MSSIM versus MS-SSIM, negative scores, identity
  limits, shorter-dimension scaling, even windows and degenerate constants.
- **Evidence chronology:** the performance page mixed several past candidates with
  current claims, and release status accumulated conflicting test counts. The
  performance guide now points to the scoped current reports and a dated archive;
  release status has one current summary with historical milestones linked separately.
- **Examples and maintenance:** the browser guide lacked a working worker example
  and depended on ambiguous import/global context. Literal module/worker snippets
  are now executed in all three engines, using rectangular inputs and checking
  buffer ownership. All 20 pages now have committed canonical source files and a
  deterministic local-only synchronization/check command.

## Page-by-page disposition

| Prepared page         | Review / resulting disposition                                                                                                               |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Home                  | Reorganized by reader task, explicit unpublished version, canonical-versus-compatible profile choice                                         |
| Usage                 | Checked against options/preparation/result code; clarified profile overrides, map geometry and errors                                        |
| Node-and-Browsers     | Checked decoded-byte contract, Sharp/Canvas setup, native imports, globals, workers, CORS and ownership; runnable examples tested            |
| FAQ                   | Rewritten around actual support questions, reference corrections, MSSIM/MS-SSIM, equality and version limits                                 |
| Results-Validation    | Replaced superseded author-mismatch claim; current generated reference statistics; historic plots explicitly archived                        |
| Algorithms            | Checked equation/weights, legacy versus canonical profiles, even sizes, quantization and zero constants; full legacy snapshot labeled        |
| Reference-fidelity    | Checked against source hashes, published-score/opinion reports and comparator controls; current measured figures retained                    |
| Comparison            | Checked fixture/protocol/output differences and current profile count; corrected “both Gaussian modes” wording                               |
| Performance           | Replaced mixed chronology with a decision/cost/memory guide; historical writeup preserved                                                    |
| All-mode-optimization | Retained as explicitly historical commit/bundle evidence; later canonical study linked; browser regressions remain visible                   |
| Validation            | Distinguished old full corpus, current stratified compatibility and independent author-reference checks; documented doc/example verification |
| Migration             | Added canonical profile to geometry rules; clarified additive options, observed fidelity changes and browser target versus evidence          |
| Modernization         | Checked implementation/tool claims and current test/package counts; kept external release boundary clear                                     |
| Dependencies          | Checked against package/lock/audit records; deliberate pins and optional Python/private comparison tooling retained                          |
| Contributors          | Checked against preserved CLA/policy/setup scripts and historical signing evidence; remote activation stays explicitly unverified            |
| Release               | Checked local guard/manual workflow/publisher template commands; removed conversational authorization framing                                |
| Release-status        | Replaced appended stale counts with one dated current summary and observed external blockers                                                 |
| Setup-access          | Checked against recorded access observations and workflow permissions; no credential values or new remote activation                         |
| _Sidebar              | Reorganized user, verification and maintainer navigation; all target pages checked                                                           |
| _Footer               | Consistent unpublished-version notice and canonical-source/release links                                                                     |

## Historical material preserved

[Original Home](history/wiki-baseline/Home.md),
[Usage](history/wiki-baseline/Usage.md),
[Node-and-Browsers](history/wiki-baseline/Node-and-Browsers.md),
[FAQ](history/wiki-baseline/FAQ.md), and
[Results-Validation](history/Results-validation-original.md) retain the old text
with archive notices. The old statements/examples are not supported instructions.
Their source commit and body hashes are recorded under the archive. The docs
check verifies those bodies, and formatting excludes the verbatim copies. Old graphs
and MAT inputs remain untouched; no scientific golden was rewritten.

## Reproduce the local wiki check

From the source checkout, after `npm ci`:

```sh
npm run docs:check
npm run wiki:sync -- --wiki-dir ../ssim-wiki
npm run wiki:check -- --wiki-dir ../ssim-wiki
```

- `docs:check` validates the 20 source/rendered page targets, anchors and local
  repository assets, then exercises synchronization/drift/ownership regressions
  using temporary directories. It is included in prepared CI.
- `wiki:sync` writes only the chosen local directory. It never fetches, pushes or
  edits GitHub. Unmanaged local pages are preserved and reported.
- `wiki:check` is read-only and fails if any managed page is missing or stale.
- Sources are the guide files under `docs/` plus Home/Sidebar/Footer under
  `docs/wiki/`. The source-to-wiki links are resolved relative to each source file,
  rather than assuming every source lives at one directory depth.

The source repository's browser suite also executes the literal documented native
module and worker snippets. Link checks cover local wiki/page/asset consistency,
not current HTTP availability of every external citation. Hosted platform jobs,
actual Safari, owner signing/admin setup and publication remain unverified external
steps, not completed by this documentation audit.

The literal Node/Sharp file example was also executed on opaque 16×24 PNG inputs.
It preserved both decoded dimensions and returned the independent constant-image
score 0.8018927660613532. No library code or original image/reference fixture changed.

A subsequent README pass added the missing `gaussian` row to the algorithm chooser
and explicit local-candidate installation instructions, linked from wiki Home.
The installed-package gate now executes the literal README quick start and checks
its score and map dimensions on Node 22, 24 and 26. The wiki plan also reflects the
committed Home/Sidebar/Footer sources and supported synchronization commands.

Equation markup follows GitHub's [documented wiki math support](https://github.blog/changelog/2022-08-09-wikis-now-support-math-and-mermaid-diagrams/).
This audit checks source structure and runnable examples locally; it does not claim
a hosted screenshot/rendering check of the unpublished pages.
