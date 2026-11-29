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
Update repository guides and wiki together. Publishing is a deliberate release:
review a version bump, run the full checks, inspect `npm pack --dry-run`, and configure
npm trusted publishing/provenance in a protected release job before publishing.
The initial 4.0.0-next.0 manifest is a local prerelease candidate, not a registry release.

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

## Documentation and the local wiki

Edit canonical guides under `docs/`; Home, Sidebar and Footer sources live under
`docs/wiki/`. The prepared wiki is generated from those sources rather than edited
independently:

```sh
npm run docs:check
npm run wiki:sync -- --wiki-dir ../ssim-wiki
npm run wiki:check -- --wiki-dir ../ssim-wiki
```

These commands only read/write local files; they never fetch, push or update GitHub.
Unmanaged local wiki pages are preserved and reported. The read-only check rejects
missing/stale pages, broken local targets/anchors/assets and changed historical
archive bodies. Wiki synchronization requires a destination outside the source
checkout. Prepared CI runs the source/workflow checks without needing a wiki clone.

The browser suite executes the literal marked module/worker snippets in
`docs/Node-and-Browsers.md`; keep those examples runnable. Historical wiki bodies
are formatter-excluded provenance: correct the current guides or archive notice,
not the preserved old text. [Wiki review](docs/Wiki-review.md) records the audited
scope and the distinction between local checks and live external availability.
