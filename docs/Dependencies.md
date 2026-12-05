# Dependencies

The published package has no runtime dependencies. Everything on this page builds, tests
or measures the library. None of it ships in the npm tarball, and `npm run test:package`
checks that.

## Development tools

The root package has fourteen development dependencies: TypeScript and typescript-eslint,
ESLint, Prettier, esbuild, Playwright, Canvas, marked and highlight.js for the site, and
two pinned reference builds of SSIM.js for regression checks.

- Canvas decodes the checked-in JPEG, GIF and BMP fixtures. Keeping one decoder keeps
  the pixels behind every recorded score the same.
- TypeScript stays on 6.0.3. typescript-eslint 8.74.0 supports TypeScript below 6.1.
- `@types/node` stays on the Node 22 line, so declarations are checked against the
  minimum supported runtime. Tests also run on Node 24 and 26.

`npm audit` reported no known vulnerabilities for the root lockfile on 2026-12-05.

## Comparison libraries

Other libraries are installed only in private packages with their own lockfiles.

| Folder                    | Holds                                                                      | Used by                                              |
| ------------------------- | -------------------------------------------------------------------------- | ---------------------------------------------------- |
| `benchmarks/libraries`    | Other SSIM libraries, and SSIM.js 3.5.0 and 4.0.1                          | [Speed comparison](Comparison.md) and the playground |
| `benchmarks/competitors`  | SSIM and pixel-diff libraries for the recorded accuracy and timing reports | [Reference fidelity](Reference-fidelity.md)          |
| `benchmarks/applications` | ODiff 4.5.0, Resemble.js 5.0.0 and looks-same 10.0.1                       | [Applications study](Applications.md)                |

`npm audit` reported no known vulnerabilities for `benchmarks/libraries` on 2026-12-05.
The other two folders record their audits beside their results:
[competitors](benchmarks/dependency-audit.json),
[applications](../benchmarks/applications/results/dependency-audit.json).

## Optional Python environments

Two pinned Python environments support research scripts. Neither is needed to build,
test or use the library.

- `generate/reference-requirements.txt`: NumPy, SciPy and xlrd, for exporting the
  authors’ score files and analysing agreement with human ratings.
- `benchmarks/competitors/python-requirements.txt`: independent scientific filters used
  as a cross-check.

No Rust, Go or WebAssembly toolchain is needed to build or use SSIM.js.
