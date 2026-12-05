# Speed beside other SSIM libraries

SSIM.js is timed against the other JavaScript SSIM libraries in wide use, and against its
own earlier releases. Every library gets the same decoded pixels and returns one score,
at its defaults. The [home page](https://obartra.github.io/ssim/#speed-section) draws
these figures and repeats the run in your browser.

## Results

<!-- LIBRARY_SPEED:START -->

| Library                      | Kind            | 1920×1080 screenshot | 1024×768 photo | 256×256 thumbnail |
| ---------------------------- | --------------- | -------------------: | -------------: | ----------------: |
| SSIM.js Weber                | Box SSIM        |                 20.8 |           6.60 |              1.05 |
| SSIM.js Gaussian             | Gaussian SSIM   |                 30.1 |           19.0 |              4.69 |
| @blazediff/ssim Hitchhiker’s | Block SSIM      |                 68.2 |           24.5 |              1.89 |
| image-ssim                   | Block SSIM      |                  109 |           18.8 |              1.43 |
| @blazediff/ssim Gaussian     | Gaussian SSIM   |                  140 |           49.6 |              10.8 |
| ssim.js 4.0.1                | Earlier SSIM.js |                  570 |            128 |              23.8 |
| ssim.js 3.5.0                | Earlier SSIM.js |                  585 |            106 |              14.7 |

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

- Each library runs at its defaults. Both SSIM.js algorithms and @blazediff/ssim Gaussian
  reduce a large image before scoring it, as the SSIM authors recommend. The block
  libraries score the full resolution in blocks.
- A faster time does not make two scores interchangeable. Different windows give
  different numbers. [Choosing an algorithm](Algorithms.md) has the measured trade
  between Gaussian and Weber.
- ssim.js 3.5.0 computes what is now Weber and returns the same scores. ssim.js 4.0.1
  computes an earlier Gaussian whose scores differ slightly from today's.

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
