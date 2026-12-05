# Historical SSIM research artifacts

The MATLAB/Octave files, MAT data, and plots in this folder are preserved as
scientific provenance. They are not part of the npm runtime or modern build.
Their historical plotted correlations have not been regenerated in this rewrite.
Running MATLAB/Octave still requires its image package and the referenced datasets.

The obsolete JavaScript scripts and their path-based/Promise SSIM API calls have
been removed. Use the supported local research CLI from the repository root:

```sh
npm ci
npm run build
npm run research -- convert-live --input generate --output /tmp/live-metadata.json
npm run research -- score-live --input /tmp/live-metadata.json --images spec/samples/LIVE --algorithm original --grayscale original --output /tmp/live-results.json
```

`convert-live` reads unquoted four-column CSV files produced by `cell2csv.m`:
reference filename, target name, computed SSIM, published SSIM. Each CSV basename
identifies its distortion directory. Empty lines are ignored; malformed records,
non-finite scores, and paths in filename fields are rejected. No fixture is an
implicit output destination.

For a quick check using the committed LIVE metadata (no MATLAB required):

```sh
npm run research -- score-live --input spec/samples/LIVE.json --images spec/samples/LIVE --algorithm original --grayscale original --limit 1 --output /tmp/live-smoke.json
```

Reports record the package/Node versions, complete options, decoded-image scores,
per-image timings, and mean absolute difference from the input reference scores.
The stored LIVE scores are rounded; differences below their rounding precision do
not indicate a regression. On the local verification run, the first image produced
0.6477800429803431 versus stored 0.64778.

To regenerate historical MATLAB inputs, run `pkg load image` and `compareLIVESSIM`
from this directory. The old plotting scripts remain available for their original
analytical workflow, but the current build/tests do not require them. Preserve the
original inputs and settings when reproducing reported results; do not overwrite
reference JSON files to make a test pass.

For current numerical checks and limitations, see [Validation](../docs/Validation.md).

## Author-reference verification

The new [fidelity study](../docs/Reference-fidelity.md) checks the author-published
LIVE/IVC scores directly and reproduces their subjective rank correlations. It
reveals historical preprocessing differences in the old port/Octave recreation;
compatibility with those outputs is distinct from published-reference fidelity.
The Node validator uses committed JSON exported unchanged from the original MAT
files. Optional export/analysis requirements are in `reference-requirements.txt`.
No historical MATLAB score or image file is overwritten.
