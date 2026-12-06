# Speed beside other SSIM libraries

SSIM.js is timed against the other JavaScript SSIM libraries in wide use, and against its
own earlier releases. Every library gets the same decoded pixels and returns its mean
SSIM score over 11×11 windows. The [home page](https://obartra.github.io/ssim/#speed-section) draws
these figures and repeats the run in your browser.

## Results

<!-- LIBRARY_SPEED:START -->

| Library                            | Kind            | 1920×1080 screenshot | 1024×768 photo | 256×256 thumbnail |
| ---------------------------------- | --------------- | -------------------: | -------------: | ----------------: |
| SSIM.js Weber                      | Box SSIM        |                 18.2 |           5.97 |              1.03 |
| SSIM.js Gaussian                   | Gaussian SSIM   |                 26.4 |           17.7 |              4.58 |
| @blazediff/ssim Hitchhiker’s, mean | Block SSIM      |                 67.5 |           22.0 |              1.77 |
| image-ssim                         | Block SSIM      |                 92.9 |           13.9 |             0.938 |
| @blazediff/ssim Gaussian           | Gaussian SSIM   |                  135 |           48.6 |              10.7 |
| ssim.js 4.0.1                      | Earlier SSIM.js |                  515 |            107 |              21.9 |
| ssim.js 3.5.0                      | Earlier SSIM.js |                  540 |            105 |              13.8 |

Median milliseconds for one comparison, fastest first on the first image pair. Recorded 2026-12-05 in Node 22.23.5 on Intel Xeon Processor @ 2.30GHz. Versions: ssim.js 5.0.1, @blazediff/ssim 2.0.0, image-ssim 0.2.0, ssim.js, earlier releases 3.5.0 and 4.0.1.

<!-- LIBRARY_SPEED:END -->

[Raw report](benchmarks/library-speed.json), with every library's score on each image
pair, the input hashes and the sample counts.

## Which libraries

A library is included when npm recorded at least 1,000 downloads of it in a week. In the
week of 28 November to 4 December 2026:

| Package         | Weekly downloads | Included                  |
| --------------- | ---------------: | ------------------------- |
| image-ssim      |        7,728,846 | Yes                       |
| ssim.js         |        1,480,112 | Yes, with 3.5.0 and 4.0.1 |
| @blazediff/ssim |           51,553 | Yes, both modes           |
| @4bitlabs/ssim  |               15 | No                        |
| ssim-ts         |               11 | No                        |
| ssim-grey       |                6 | No                        |

Two kinds of tool are left out whatever their use:

- Pixel-diff tools such as pixelmatch. They count changed pixels, which is a different
  job, so their times say nothing about SSIM. The [applications study](Applications.md)
  compares what each kind of tool detects.
- Native bindings and WebAssembly builds. They are compiled code with their own install
  and platform limits. This page compares JavaScript with JavaScript.

## How to read it

The libraries compute three kinds of SSIM.

| Kind          | Windows                                                 | Rows                                       |
| ------------- | ------------------------------------------------------- | ------------------------------------------ |
| Gaussian SSIM | Weighted 11×11, the configuration the authors published | SSIM.js Gaussian, @blazediff/ssim Gaussian |
| Box SSIM      | Uniform, every position                                 | SSIM.js Weber                              |
| Block SSIM    | Uniform, non-overlapping, so far fewer per image        | image-ssim, @blazediff/ssim Hitchhiker’s   |

- Every row is a mean SSIM over 11×11 windows. Other options stay at each library's
  defaults. Both SSIM.js algorithms and @blazediff/ssim Gaussian reduce a large image
  before scoring it, as the SSIM authors recommend. The block libraries score the full
  resolution in blocks.
- @blazediff/ssim's Hitchhiker's mode pools by variation by default: it returns
  `1 - stddev/mean` of the local scores, which is a different statistic. Here it runs
  with `covPooling: false`, its own option for a plain mean, so it is compared like for
  like. On the authors' images its default pooling tracks human ratings better than its
  mean does: 0.931 against 0.928 on LIVE, and 0.844 against 0.808 on IVC. The
  [accuracy report](benchmarks/library-accuracy.json) records both settings.
- A faster time does not make two scores interchangeable. Different windows give
  different numbers. [Choosing an algorithm](Algorithms.md) has the measured trade
  between Gaussian and Weber.
- ssim.js 3.5.0 computes what is now Weber and returns the same scores. ssim.js 4.0.1
  computes an earlier Gaussian whose scores differ slightly from today's.

## Accuracy

The same libraries, with the same settings, also score the 1,167 image pairs the SSIM
authors published results for. `npm run benchmark:accuracy` records how far each sits
from the published scores and how well each tracks the human ratings on LIVE and IVC.
The [home page](https://obartra.github.io/ssim/#accuracy) draws the table, and the
[raw report](benchmarks/library-accuracy.json) holds every figure.
[Reference fidelity](Reference-fidelity.md) explains why SSIM.js Gaussian matches.

## Method

- Input: decoded RGBA pixels already in memory, identical for every library. Imports,
  image decoding and process start are outside the timer.
- Three image pairs, built from arithmetic so Node and every browser time the same
  pixels: a 1920×1080 screenshot with one control changed, a 1024×768 photo-like image
  with every pixel changed, and a 256×256 thumbnail with every pixel changed.
- Each library runs in a fresh process in every round, and the order rotates between
  rounds. Calls are warmed first, then sampled in batches of about 8 ms. The figure is
  the median of all samples.
- One machine and three image pairs do not describe every device or workload. Run it on
  yours.

## Reproduce

```sh
npm ci
npm run build
npm ci --prefix benchmarks/libraries
npm run benchmark:libraries
```

The libraries are pinned in `benchmarks/libraries` and never ship in the npm package.
The image pairs are in `demo/speed-fixtures.mjs` and the adapters in
`demo/speed-adapters.mjs`. The site and this report share both files.
