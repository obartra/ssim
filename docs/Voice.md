# Voice

SSIM.js writes the way it measures: plainly, with the number attached and the limit stated.

This page defines that voice. It applies to the site, the README, the package description, interface text and error messages.

## How SSIM.js describes itself

Use these lines as written. Do not paraphrase them from page to page.

| Length        | Line                                                                                                                                                                                                                                                                                                           |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tagline       | Structural image similarity for JavaScript                                                                                                                                                                                                                                                                     |
| One sentence  | SSIM.js gives two images one similarity score and a map of where they differ.                                                                                                                                                                                                                                  |
| One paragraph | SSIM.js is a JavaScript library that measures structural similarity (SSIM) between two images. It returns one score and, on request, a map of where the images differ. It runs in Node.js and browsers with no runtime dependencies, and its default algorithm reproduces the authors’ 1,167 published scores. |

## Where it comes from

The large open-source frontend projects all introduce themselves the same way: one line that names the thing and what it is for.

| Project    | Its own line                                      |
| ---------- | ------------------------------------------------- |
| React      | “The library for web and native user interfaces”  |
| Next.js    | “The React Framework for the Web”                 |
| Vite       | “The Build Tool for the Web”                      |
| Astro      | “The web framework for content-driven websites”   |
| TypeScript | “TypeScript is JavaScript with syntax for types.” |
| Biome      | “One toolchain for your web project”              |

Three more habits recur on those sites. Section headings are instructions to the reader. Buttons name the page they open. A speed or compatibility claim comes with its percentage or the machine it ran on.

Some of them also lean on adjectives such as “blazing” or “versatile”. A measurement library cannot afford those, so SSIM.js keeps the structure and replaces the adjectives with numbers.

## Rules

1. **Say what it is first.** Open a page with one of the lines above, or a sentence built the same way: the thing, then what it is for.
2. **Lead with the verb.** Tell the reader what to do or what happens. Address the reader as “you”. The subject is SSIM.js or the thing itself, never “we”.
3. **Keep sentences short and in the present tense.** Two short sentences beat one long one. Fragments belong in headings only.
4. **Attach the number.** A claim about size, speed or accuracy carries its figure and its conditions. With no measurement, make no claim. Avoid these words unless a number sits beside them: fast, faster, small, accurate, robust, simple, easy, just, carefully, very.
5. **State the limit beside the claim.** “A score is not a percentage.” “Agreement to floating-point precision, not a promise of bitwise identity.”
6. **One name per thing.** Use the glossary below.
7. **Labels say what happens.** Verb plus object, in sentence case: “Compare images”, “Load image”, “Read the guide”. An error says how to recover.
8. **Describe what is, not what was.** Say what a thing does now. Earlier versions and removed options belong in the changelog, the migration guide and the archive in `docs/history`. One exception carries its own numbers: the speed comparison times ssim.js 3.5.0 and 4.0.1, so a reader can weigh the upgrade.

## Glossary

| Write                             | For                                                                                      | Not                                                 |
| --------------------------------- | ---------------------------------------------------------------------------------------- | --------------------------------------------------- |
| SSIM.js                           | The library                                                                              | “ssim.js” in prose, “the tool”                      |
| SSIM                              | The metric. Write “structural similarity” at first mention on a page                     | “SSIM index”                                        |
| score                             | The result. “Mean SSIM” at first mention; `mssim` in code                                | “rating”, “percentage”                              |
| similarity map                    | The per-window scores; `ssim_map` in code                                                | “heatmap”, “local map”, “numeric map”               |
| algorithm                         | Gaussian or Weber. “Profile” only in reference pages, for an algorithm plus its defaults | “mode”, “variant”                                   |
| playground                        | The live comparison on its own page                                                      | “demo”                                              |
| explorer                          | The tiles on the home page that share one pixel error                                    | “widget”, “visualizer”                              |
| the authors                       | Wang, Bovik, Sheikh and Simoncelli; “the authors’ reference” for their code and scores   | “upstream”, “the original”                          |
| reference image, comparison image | The two inputs                                                                           | “first”, “second”                                   |
| Guide, Research                   | The two site sections                                                                    | “Developer guide”, “Evidence”, “Research & results” |

## Mechanics

- Sentence case for headings and buttons.
- Numerals for anything measured or counted: 1,167 scores, 27 samples, 3 rounds.
- Dimensions are compact: 11×11 windows, a 256×256 image. Multiplication is spaced: 8.17 × 10<sup>−14</sup>.
- A space between a number and its unit: 3.92 KiB, 12 ms.
- Curly quotes and apostrophes in prose. Straight quotes in code.
- No exclamation marks.
- Link text names the destination: “Read the research”, not “learn more”.

## Before and after

| Before                                                                        | After                                                                                              | Rule |
| ----------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- | ---- |
| We reproduce the authors’ published scores.                                   | SSIM.js reproduces the authors’ 1,167 published scores.                                            | 2, 4 |
| Weber is the faster dense-box alternative.                                    | Weber takes 35% of Gaussian’s time. Its scores differ from the published ones by 0.024 on average. | 4    |
| Dense box windows; the previous default pipeline.                             | Uniform windows computed from rolling sums.                                                        | 8    |
| Images must have matching dimensions. This demo does not resize or crop them. | Load two images with the same dimensions. The playground does not resize or crop.                  | 6, 7 |
| Small library. Carefully checked.                                             | Small library. Checked against the published scores.                                               | 4    |
| Explore the research                                                          | Read the research                                                                                  | 7    |
