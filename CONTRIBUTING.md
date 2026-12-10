# Contributing

## Before you open a pull request

Contributions are licensed under the project's [MIT license](LICENSE). GitHub's terms
apply a repository's license to whatever is contributed to it, so there is nothing to
sign. By opening a pull request you confirm that you have the right to contribute the
code. Identify any third-party code and its license in the pull request.

## Set up

Use Node.js 22.14 or later with npm and the committed `package-lock.json`. The library
has no runtime dependencies. `canvas` is a development dependency that decodes the image
fixtures; a platform without a prebuilt binary needs its native build tools.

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

Build before testing: the tests import `dist`, so the JavaScript that consumers receive
is the JavaScript under test. [How SSIM.js is checked](docs/Validation.md) explains what
each gate compares against.

## Code

- Tests live under `spec/` and run with `node:test` and `node:assert`. Reference values
  are ordinary assertions and JSON fixtures. Do not regenerate a reference to hide
  numerical drift.
- `npm run format` formats source and documentation. ESLint checks source, tests, build
  scripts and configuration. The research scripts in `generate/` are excluded.
- Runtime imports use explicit extensions. Type-only imports use `import type`.
- Conventional commits help reviewers. No commit tooling is required.

## Numerical changes

Run the Weber regression corpus as well:

```sh
npm run validate:corpus -- --output /tmp/corpus.json
# Every indexed pair, as the release workflow does:
npm run validate:corpus -- --all-live --output /tmp/full-corpus.json
npm run validate:reference -- --output /tmp/reference.json
```

Keep weights, sampling, downsampling and grayscale rounding as they are, or document
the error bound that changes. Compare full maps, not only the pooled score.

## Speed claims

Timings never gate correctness. To publish one, record it:

```sh
npm ci --prefix benchmarks/libraries
npm run benchmark:libraries    # SSIM.js beside other SSIM libraries
npm run benchmark:accuracy     # the same libraries against published scores and ratings
npm run benchmark:algorithms   # Gaussian beside Weber
```

Each command rewrites its report under `docs/benchmarks` and the sentences that quote
it. Commit them together. Say what was timed, on which images and on which machine.
One machine’s result is not a claim about every device.

## Documentation and the site

The public home is [obartra.github.io/ssim](https://obartra.github.io/ssim/). The
README is a short front door to it. The home page and the playground live in `demo/`, the
guide and research overview in `demo/guide.md` and `demo/research.md`, and the deeper
pages in `docs/`. Earlier studies and logs are kept in `docs/history` and are not
published.

```sh
npm ci --prefix benchmarks/libraries
npm run site:build
npm run dev
npm run test:site
```

`npm run test:site` needs Playwright Chromium. It checks every page, link and anchor,
then drives the playground, the explorer, the accuracy table and the speed comparison. The Pages workflow
repeats it before deploying `demo/dist` from `master`.

Write in the [SSIM.js voice](docs/Voice.md): what it is first, the number beside the
claim, one name per thing. The browser suite runs the marked examples in
`docs/Node-and-Browsers.md`, and `npm run test:package` runs the README quick start, so
keep both runnable.

The site is also published in Spanish, French, Japanese, Korean, Brazilian Portuguese and Simplified Chinese, from
the files in `i18n/`. Write changes in English; you do not need to translate them. After
changing text on the home page or the playground, or a string passed to `t()`, run `npm run i18n:extract`. Until a
translation catches up, its page shows the English text, or a note linking to the English
page. [i18n/README.md](i18n/README.md) describes the format for translators.

## Release notes and the upgrade guide

Every release in `CHANGELOG.md` has one `### Migration` section. Give the upgrade steps
with examples, or write `No migration required.` Use absolute URLs inside those sections
so they work in the changelog and in the generated guide.

Edit the changelog, then run `npm run migration:sync`. It generates `docs/Migration.md`,
so do not edit that file by hand. `npm run docs:check` rejects missing notes, duplicate
releases, a newest release that does not match `package.json`, and a stale guide. The
check keeps the two files in step. Reviewers still judge whether the steps are complete.

## Releases

Publishing is a manual workflow with its own checks. See [Release](docs/Release.md).
