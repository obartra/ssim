# Contributing

External contributors must sign the [existing individual CLA](CLA.md) when CLA
Assistant requests it. Follow the bot’s signing link on your PR. Existing signatures
remain with the hosted integration; a sign-off or checkbox is not a CLA signature.
Identify third-party code and license terms, and confirm any employer authorization
required by the agreement. See [Contributor setup](docs/Contributors.md) for the
automated check and one-time owner activation. This setup is currently local only.

Use maintained Node.js LTS (22.14+), with npm and the committed package-lock.json.
The published library has no runtime dependencies. The native `canvas` decoder is
a development dependency retained to preserve historical image-fixture decoding.
Platforms without a prebuilt binary need its native build dependencies.

```sh
npm ci
npm run lint
npm run build
npm run typecheck
npm test
npm run test:coverage
npm run test:package
npx playwright install --with-deps chromium firefox webkit
npm run test:browser
```

Build before testing: historical IVC comparisons load `dist`. The TypeScript suite runs directly in Node with native type stripping and
`node:test`/`node:assert`. Scientific reference values are ordinary assertions and
JSON fixtures; there is no snapshot-generation step or Jest transformer.
Native V8 coverage checks the built, unbundled JavaScript implementation; browser
bundles have separate Playwright checks. Coverage metrics differ from Istanbul
and are documented in the modernization guide. Do not regenerate references to
hide numerical drift. Use `npm run format` for source and documentation formatting.

ESLint flat configuration checks source TypeScript, tests, build scripts, and
configuration. Historical test fixtures allow explicit `any`; production source
does not. Archived scientific generation scripts in `generate/` are excluded from
linting and remain historical tooling, not a supported application CLI.

For comparison timings, build and run `npm run benchmark`. It records medians on
decoded fixtures against 3.5.0; timing differences are not correctness assertions.
See [Performance](docs/Performance.md) for the accumulator memory tradeoff.

The package check installs a real tarball into a temporary offline consumer. It
checks CJS/ESM loading, default/named imports, declarations with NodeNext resolution,
and numerical equivalence within 1e-12 against the pinned development-only npm
3.5.0 baseline.
Playwright checks ESM and script builds in Chromium, Firefox, and WebKit with
cross-engine tolerances of 1e-12 for scores and map values. WebKit is a Safari-engine
proxy. The separate `npm run test:safari` uses Apple’s actual browser on macOS;
see [Validation](docs/Validation.md) for local vendor-build evidence and setup.

CI checks Node 22/24/26 and the three browser engines, with prepared Windows/macOS
package jobs and an actual Safari WebDriver job. It has read-only repository
permissions and never publishes. See [Migration](docs/Migration.md) for supported
runtimes, and [Modernization](docs/Modernization.md) for architecture and release status.
The excluded WASM/Go experiments are documented in [Performance](docs/Performance.md).

Use conventional commits if useful to reviewers; there is no required commit CLI.
Update the site and repository guides together. Publishing is a deliberate release:
review a version bump, run the full checks, inspect `npm pack --dry-run`, and configure
npm trusted publishing/provenance in a protected release job before publishing.
Publication uses the manually dispatched release workflow and the version in `package.json`.

Test files and helpers live under `spec/package.json` with `type: module`. Runtime
imports use explicit extensions; type-only imports use `import type`. Tests import
the built library so that the same JavaScript consumers receive is under test.
`tsc --noEmit` separately checks tests with `erasableSyntaxOnly` and `verbatimModuleSyntax`.
The strip-types flag is explicit for early supported Node 22 releases. The native
runner executes the module suite serially without process isolation, like the former
in-band Jest setup. There is no custom Jest compatibility layer or loader.

For comparisons with other libraries, run `npm ci --prefix benchmarks/competitors`,
then `npm run benchmark:compare -- --output docs/benchmarks/comparison-node24.json`
and `npm run benchmark:report`. Regenerate the SVG with Python/matplotlib using
`scripts/plot-comparison.py`. Commit raw results, exact versions/settings, and the
chart together. The comparison tools are isolated and never shipped. Distinguish
sampling, metric, output, precision, and native/JS execution when describing wins;
do not turn one machine's results into a universal fastest-library claim.

For numerical/optimization changes, also run:

```sh
npm run validate:corpus -- --output /tmp/corpus.json
# All indexed LIVE images as well as IVC/Lena/aspect ratio:
npm run validate:corpus -- --all-live --output /tmp/full-corpus.json
```

CI includes the stratified corpus gate; release validation uses the full index.
Preserve weights, sampling, downsampling, grayscale rounding, and documented error
bounds. Compare full maps, not just a pooled score. Distinct approximation modes
are not interchangeable equivalence proofs. Performance reports must identify
returned outputs and use the fingerprinted harness; do not turn host-specific
timings into correctness thresholds. See [Algorithms](docs/Algorithms.md),
[Comparison](docs/Comparison.md), and [Setup access](docs/Setup-access.md).

## Documentation and GitHub Pages

The public home is [obartra.github.io/ssim](https://obartra.github.io/ssim/).
Edit the playground under `demo/`, the short introductions in `demo/guide.md` and
`demo/research.md`, and deeper guides under `docs/`. The build renders Markdown
with local navigation, figures, evidence downloads and heading links.

```sh
npm ci --prefix benchmarks/competitors
npm run site:build
npm run dev
npm run docs:check
npm run test:site
```

The site test needs Playwright Chromium (`npx playwright install chromium`). It
checks every generated page's local links/anchors, live comparison, image upload,
benchmark export and mobile layouts. The Pages workflow repeats that check before
deploying `demo/dist` from `master`. No npm publication is needed for site updates.
The README quick start is exercised by `npm run test:package`.

Research figures are generated from committed per-image evidence by
`scripts/plot-site-research.py` (Python with matplotlib); commit regenerated SVGs
with changes to their source reports. Keep numerical claims tied to the recorded
settings and datasets. The short overview links to full methods and raw data.

The wiki is retired. `npm run wiki:sync -- --wiki-dir ../ssim-wiki` generates
signposts to the corresponding Pages documents, preserving old URLs. It never
pushes; `wiki:check` detects drift. Existing wiki history and historical source
bodies remain available. Do not edit the preserved archive text.

The browser suite executes the marked module/worker snippets in
`docs/Node-and-Browsers.md`; keep those examples runnable.

## Keep release and migration notes together

Every release in `CHANGELOG.md` needs one `### Migration` section: give actionable
upgrade steps and examples, or explicitly write `No migration required.` when
there is nothing for consumers to do. Use absolute URLs for links inside these
shared sections so they work in both the root changelog and the generated guide.
An optional `## Unreleased` entry follows the same rule.

Edit the changelog, then run `npm run migration:sync`. This generates
`docs/Migration.md`; do not edit the generated guide directly. Run `npm run docs:check`
before committing both files. The newest numbered changelog release must match
`package.json`. CI, site builds and the publishing workflow reject missing notes,
duplicate releases, version mismatches or stale generated guidance.

Reviewers must still judge whether migration instructions cover the actual API
changes: automation guarantees the shared text stays in sync, not that prose is
complete or correct.
