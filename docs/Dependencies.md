# Dependency and obsolete-code review

Registry and security metadata were checked on 2026-11-29. The package has **zero
production dependencies** and eleven direct development dependencies. Both the root
and isolated competitor lockfiles reported **zero known vulnerabilities**. These results apply to the recorded lockfile hashes.
[Recorded audit/version metadata](benchmarks/dependency-audit.json).

All direct tools are current within their supported ranges. Two newer majors are
intentionally excluded:

- TypeScript 7.0.2 is available; the installed typescript-eslint 8.74.0 declares
  support for TypeScript `<6.1`. Keep 6.0.3 until that integration supports the
  newer compiler. Do not remove the type/lint checks merely to install a higher number.
- Node 26 type definitions are available; `@types/node` 22.20.7 keeps declarations
  checked against the actual minimum Node 22 runtime. Runtime tests also exercise 24/26.

Canvas is used only to decode the checked-in JPEG/GIF/BMP scientific fixtures.
Keeping the decoder preserves pixel provenance; removing it would require validating
another decoder against those images. `ssim-legacy` is deliberately frozen at
3.5.0 as an independent compatibility oracle. Neither is a runtime requirement.

The eight comparison packages and their lockfile are isolated under
`benchmarks/competitors`. The pinned versions matched current registry releases
at audit time, including the old but still latest `image-ssim@0.2.0`. Benchmark
packages are explicitly excluded from the published tarball. No Rust, Go, or WASM
compiler is needed to build or use SSIM.js.

## Retired during this optimization pass

- The unused MATLAB emulation layer: convolution/padding/cropping, ones/zeros,
  transpose, filter construction, RGB conversion wrappers, and matrix arithmetic.
- The superseded standalone downsampling and prefix/window helper implementations.
- Tests that only asserted the behavior of those removed internal utilities.
  Direct equation tests, scientific fixtures, full-map compatibility, and browser
  consumers now exercise the actual library instead.
- The test image loader's unused URL fetching, silent resizing, and Buffer-loading
  branches, plus an unused matrix conversion helper. Tests decode local files at
  original dimensions.
- Stale Node 6 performance advice in source comments. Browser optimizations are
  checked with complete calls in Chromium, Firefox, and WebKit instead.

Earlier modernization already removed Jest/ts-jest, Babel, Webpack/ts-loader,
legacy polyfills, old release tooling, and unused runtime libraries. No production or root development package was added for the optimization passes. The
additional corpus/browser checks use existing Node, Canvas, and Playwright tools.

The all-mode follow-up adds `ssim-grey@0.1.0` and the browser-only
`@dannadori/image-score-js@1.0.13` to the private comparison project. The latter's
old Buffer initialization assumption is handled explicitly by its benchmark
adapter, never by the production library. `fast-ssim-wasm@0.1.0` was inspected and
removed because its published API returns deduplication/clustering decisions.
The optional scientific track uses a pinned Python environment
([requirements](../benchmarks/competitors/python-requirements.txt)); it is separate
from npm dependencies and the standard build/tests. The npm audit is advisory
evidence for npm lockfiles, not an audit of those Python wheels or embedded WASM.

Author-score export and subjective-correlation analysis optionally use the pinned
`generate/reference-requirements.txt` environment (NumPy/SciPy and xlrd for the
original filename/MOS spreadsheet). Python is not needed for the committed JSON
fixtures, normal tests, the Node reference validator, or the library runtime.

The application study isolates ODiff 4.5.0, Resemble.js 5.0.0 and looks-same 10.0.1
under `benchmarks/applications`. Resemble's obsolete optional Canvas 2 is explicitly
overridden to supported Canvas 3.2.3. The study's recorded npm audit reports zero
known vulnerabilities ([recorded audit](../benchmarks/applications/results/dependency-audit.json));
optional platform bindings are included in its lockfile.
These tools and their transitive packages are development-only comparators, excluded
from consumer builds/tarballs. The root eleven development packages and zero
consumer dependencies are unchanged. See [the study](Applications.md) for API and
timing-domain differences rather than assuming these packages do identical work.
