# How SSIM.js is checked

Every release passes the same gates. Each one below names what it compares against and
how to run it.

## Published scores

`npm run validate:reference` scores every image pair the SSIM authors published results
for: 982 LIVE records and 185 IVC images. All 1,167 Gaussian scores must match the
published values to within 10<sup>−10</sup>. The measured maximum is
8.17 × 10<sup>−14</sup>. Source file hashes and the rating order are verified before any
image is decoded. [Reference fidelity](Reference-fidelity.md) has the method and the
raw report.

## Independent formulas

The unit suite derives expected values without using the library:

- A constant image has a closed-form luminance term. It is checked for small windows
  and for 181, 182 and 256-pixel windows, where wide sums are at risk of overflow.
- A contrast-reversed checkerboard has a negative score that can be derived by hand.
  It is checked at every map position for even and odd Gaussian windows.
- Local moments are recomputed directly for every window and compared with the
  separable and rolling implementations, on fractional inputs and rectangular images.
- The packed grayscale conversion is checked for all 16,777,216 RGB colors.

`npm test` runs 89 tests. `npm run test:coverage` requires 100% line, branch and
function coverage of the core, measured by V8 on the built files.

## Weber regression corpus

`npm run validate:corpus` compares Weber scores and full maps with a pinned reference
build on indexed image pairs, to within 10<sup>−12</sup>. CI runs a stratified set of
269 pairs. The release workflow adds `--all-live` and runs all 1,201: 982 LIVE, 195 IVC
and 24 aspect-ratio pairs, 190,615,194 map values in total. The largest measured
differences are 2.2 × 10<sup>−16</sup> in a map value and 1.8 × 10<sup>−14</sup> in a
mean score. The command refuses to write a report if the compiled bundle
changes while it runs.

## Browsers

`npm run test:browser` runs the ESM and script builds in Chromium, Firefox and WebKit
through Playwright. Scores and full maps must agree across engines to within
10<sup>−12</sup>. The same run executes the guide's browser, worker and loader examples
as written. WebKit is the Safari engine, not Safari itself: `npm run test:safari` drives
Safari on macOS, and CI runs it there.

## The published package

`npm run test:package` packs the library, installs the tarball into an empty project and
imports it as ESM, as CommonJS and through a bundler. It also runs the README quick
start as written. CI repeats this on Node 22, 24 and 26, and on Windows and macOS.

## Reports

Scripts that write figures into the docs recompute every median and aggregate from raw
samples first, and stop if the bundle, the inputs or the harness changed since the run.
Tests alter recorded reports on purpose, by dropping samples, changing hashes and
weakening tolerances, and require each altered report to be rejected.

## The site

`npm run test:site` builds every page, checks each local link, anchor and asset, then
drives the playground, the explorer, the accuracy table and the speed comparison in a
browser.
`npm run test:demo` runs the benchmark worker on the built bundle.

## Run everything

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
npm run test:site
```
