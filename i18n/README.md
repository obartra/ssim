# Translations

The site is written in English and published in Spanish (`es`), French (`fr`), Japanese (`ja`), Korean (`ko`), Brazilian Portuguese (`pt-BR`) and Simplified Chinese (`zh-CN`). English pages stay at the site root; each translation lives in its own folder (`/es/`, `/fr/`, `/ja/`, `/ko/`, `/pt-br/`, `/zh/`).

## What gets translated

| Source                                         | Translation                                                  |
| ---------------------------------------------- | ------------------------------------------------------------ |
| Home page and playground, `i18n/en/pages.json` | `i18n/<code>/pages.json`: same keys, translated values       |
| Script and page chrome, `i18n/en/strings.json` | `i18n/<code>/strings.json`: same keys, translated values     |
| `CHANGELOG.md`, `demo/*.md`, `docs/*.md`       | `i18n/<code>/<same path>`, for example `i18n/es/docs/FAQ.md` |

`i18n/en/*.json` are generated. Run `npm run i18n:extract` after changing text on the home page or the playground or a string passed to `t()`.

## Rules

- Follow [the voice guide](../docs/Voice.md) in the target language: plain, short, present tense, the number attached, no exclamation marks, no em dashes. Address the reader the way technical documentation in that language does: `tú` in Spanish, `vous` in French, です/ます in Japanese, 합니다체 in Korean, `você` in Brazilian Portuguese, and plain written Chinese without 您.
- Keep these as written: SSIM.js, SSIM, Gaussian, Weber, library and package names, API names, option names, file names, Node.js, npm, LIVE, IVC.
- **Pages and strings.** Keep every HTML tag and attribute exactly as in the English value, in any order the sentence needs. Keep every `{placeholder}` and translate around it.
- **Markdown.** Keep the same headings, at the same levels and in the same order. Keep code blocks and inline code byte for byte, comments included. Translate link text, never link targets or `#anchors`. Keep `<!-- NAME:START -->` and `<!-- NAME:END -->` comments; translate what sits between them, numbers unchanged. Keep numbers, units and dimensions as in English, with English digits and the decimal point; the scripts write figures the same way.
- Check a page with `node scripts/i18n-check.mjs --file i18n/<code>/<path>`, and everything with `npm run i18n:check`.
- When a page matches the current English, record it with `npm run i18n:stamp -- <code>`. A page whose English source changes after that shows readers a note linking to the English page until the translation catches up.
