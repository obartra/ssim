# Historical Bezkrovny comparison

The plots and `compare.m` are historical research artifacts. Their correlation
claims describe that experiment and are not new measurements of the 4.x library.

The old `genresults.js` used an obsolete image-loading API and has been removed.
After generating the four-column CSV files with `../compareLIVESSIM.m`, use:

```sh
npm run build
npm run research -- convert-live --input generate --output /tmp/live-metadata.json
npm run research -- score-live --input /tmp/live-metadata.json --images spec/samples/LIVE --algorithm bezkrovny --grayscale original --format dat --output generate/bezkrovny/out.dat
```

Run these commands from the repository root. DAT output preserves the six-column
order expected by the historical plotting script: reference, distortion, target,
reference SSIM, published SSIM, and Bezkrovny SSIM rounded to five significant digits.
DAT output requires published scores, which the converted four-column CSV provides;
older committed JSON metadata omitting those values can still produce JSON reports.

If reproducing plots in MATLAB/Octave, run `pkg load image`, then the original
`compare('jpeg', 228, 460)` or other distortion ranges documented in `compare.m`.
The new CLI is covered by a complete temporary-image/CSV/report test. The historical
plots themselves have not been regenerated or validated in this rewrite.
