# SSIM.js website and playground

Live site: [obartra.github.io/ssim](https://obartra.github.io/ssim/).

The home page opens with the explorer: one portrait altered five ways at the same pixel
error, each scored by SSIM.js. The playground (`playground.html`) takes a sample or your
own image, makes the comparison image with one of the same five distortions at a chosen
error, or takes a second image of your own. It shows the score and the similarity map and
can benchmark the same decoded bytes locally. Nothing is uploaded. The URL keeps the
playground's settings, and each explorer tile links to its own setup.

From the source checkout:

```sh
npm ci
npm ci --prefix benchmarks/competitors
npm run demo:build
npm run dev
```

Open `http://localhost:3000`. The demo uses the same built core and optional browser
loader as package consumers. Comparator packages remain in a separate private
development package; demo code and comparators do not ship in the npm library.

The benchmark runs in a module worker, warms every implementation, rotates order
across three rounds and reports the median of 27 samples. Batched samples target
8 ms with at most 16 calls. Input hashes, raw samples, browser version and bundle
hashes are included in the downloadable JSON. Inputs are checked for mutation.

The supported choices are Gaussian and Weber. The optional benchmark also includes
two pinned external comparison paths.

All rows receive the same decoded RGBA and 11×11 windows. Gaussian rows use automatic scale selection; box/coarse rows use full resolution. Sampling alignment, rounding and retained dimensions can differ between packages. Different weights,
grayscale precision, sampling and output contracts mean their scores need not
match. SSIM.js returns a numeric map; the pinned BlazeDiff paths return scores.
Decode/import/worker startup/rendering are outside the comparison timer; normal
preparation, comparison and returned output are included. Browser scheduling and
GC still affect measurements. Native Rust and WASM are not included in this browser
demo; see the repository studies for those comparisons.

Sources: `spec/samples/einstein/Q1.gif` and three LIVE photos in `demo/samples/` (see `demo/samples/SOURCES.md`); comparators: `@blazediff/ssim@2.0.0` (MIT,
license copied into the built site). Images retain natural dimensions. Mismatched,
too-small and over-8-million-pixel inputs are rejected by the demo.

## Site structure

- `index.html`, `app.mjs`, `style.css`: playground, usage example and introduction to SSIM.
- `fonts/`, `mark.svg`: self-hosted IBM Plex (OFL 1.1, see `fonts/LICENSE.txt`) and the site mark.
  The similarity colors are the `--ramp` stops in `style.css`; `app.mjs` reads them to paint the map.
- `guide.md`: getting started with browser and Node examples.
- `research.md`: evidence overview; figures derive from committed per-image data.
- `../docs/*.md`: detailed API, methods and research, rendered by `build-site.mjs`.

`npm run test:site` checks generated links and browser interactions. GitHub Actions
builds, checks and publishes this directory on changes to `master`.
