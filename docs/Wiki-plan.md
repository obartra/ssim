# Wiki refresh and source of truth

The wiki is a separate git repository. The existing local checkout has been fetched
without resetting or overwriting its two documentation commits. On 2026-11-29 the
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

The repository's `docs/` pages are the editable source for mirrored guide pages.
The wiki copy rewrites relative links to wiki pages or source/data URLs; Home,
sidebar, and footer are wiki-specific navigation. This avoids maintaining two
independent explanations of options, performance, or release prerequisites.

## Publishing the prepared refresh

After the repository is unarchived and an owner has wiki write access, review the
local wiki diff, check all links/images against the corresponding source commit,
and submit the prepared wiki commits. Preserve existing history and historical
research pages. Fetch again before submission in case another maintainer has edited
upstream. There is no background wiki publisher or stored wiki token.
