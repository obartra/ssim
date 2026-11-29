# Wiki refresh and source of truth

The wiki is a separate git repository. The existing local checkout has been fetched
without resetting or overwriting its prepared documentation history. On 2026-11-29 the
remote head still matched the original `7bba898` baseline. No remote wiki edits
were made; the source repository is still archived.

## Reader paths

| Reader's goal                 | Pages                                                   |
| ----------------------------- | ------------------------------------------------------- |
| Run a comparison immediately  | Home → Usage → Node and browsers                        |
| Choose a metric/library       | Comparison → Algorithms → FAQ                           |
| Understand speed and accuracy | Performance → Algorithms → Validation                   |
| Upgrade existing code         | Migration                                               |
| Contribute                    | Contributors → Validation                               |
| Maintain/release              | Modernization → Setup access → Release → Release status |
| Reproduce old scientific work | Results validation → repository `generate/README.md`    |

Keep Home short and add a sidebar with these paths. Results validation and old plots
must retain their historical context, settings, and provenance. They are not current
performance measurements or proof that all SSIM variants have identical scores.

The repository's `docs/` pages are the editable source for mirrored guide pages;
Home, sidebar, and footer also have committed sources under `docs/wiki/`. The wiki
copy rewrites relative links to wiki pages or source/data URLs. This avoids
maintaining two independent explanations of options, performance, or release
prerequisites. See the [page-by-page audit](Wiki-review.md).

From the candidate source checkout:

```sh
npm run docs:check
npm run wiki:sync -- --wiki-dir ../ssim-wiki
npm run wiki:check -- --wiki-dir ../ssim-wiki
```

These commands validate and synchronize local files only. Source checks run in
prepared CI; no wiki token, network access or remote publication is involved.

## Publishing the prepared refresh

After the repository is unarchived and an owner has wiki write access, review the
local wiki diff, check all links/images against the corresponding source commit,
and submit the prepared wiki commits. Preserve existing history and historical
research pages. Fetch again before submission in case another maintainer has edited
upstream. There is no background wiki publisher or stored wiki token.
