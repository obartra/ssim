# Release and contributor setup access

The library and its normal CI need **no application secrets**. Images stay in the
calling process. Publishing and repository administration need the following access;
do not paste credentials into issues, Markdown, chat, or the repository.

| Task                                    | Access/configuration needed                                                                                                                                                    | Secret to store in this repository                                                                   |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------- |
| Tests, builds, browser checks, research | Public dependencies and the checked-in images; CI uses read-only `contents` permission                                                                                         | None                                                                                                 |
| npm publishing                          | Package owner configures npm trusted publishing for `obartra/ssim`, `release.yml`, environment `npm`; the release job requests `id-token: write` and publishes with provenance | None; use short-lived OIDC credentials, not `NPM_TOKEN`                                              |
| Unarchive and repository settings       | Owner session or a GitHub credential/App installation with repository administration write access                                                                              | None in CI; owner administration access is separate from the release job                             |
| Submit source/workflow changes          | Authenticated git/PR access with repository contents and workflow write permissions                                                                                            | None in the package or its build                                                                     |
| Update GitHub wiki                      | Authenticated write access to `https://github.com/obartra/ssim.wiki.git`                                                                                                       | None in the package; use the owner's normal git credential manager                                   |
| Contributor agreement enforcement       | Hosted CLA Assistant App installation/linkage, existing agreement/signature records, and a real signed test PR; administration access applies the separate App-bound ruleset   | No App private key or personal token in this repository; the hosted provider manages its credentials |
| Actual Safari CI                        | macOS runner and Apple's enabled `safaridriver`                                                                                                                                | None                                                                                                 |

## Current setup, 2026-12-05

The repository is unarchived. The GitHub `npm` environment exists and only permits
`master`. npm trusted publishing is configured for `obartra/ssim`, workflow
`release.yml`, environment `npm`, with direct publication enabled. No npm token
is stored in the repository. All nine hosted CI jobs pass; obsolete CircleCI and
Code Climate webhooks are disabled. The existing CLA requirement remains enabled,
but its legacy service did not post a status for PR #332; the owner explicitly
authorized the merge override for that release. Future contributor signing still
needs the integration repair described in [Contributors](../Contributors.md).
The older observations below describe the handoff session only.

## Observed configuration, 2026-11-29

- The public wiki fetched successfully. Its upstream head remains
  `7bba898b4661a5c2788413fe7e8a12d1d38404d9`. The refreshed pages are local commits.
- Repository environment names can be read: only `github-pages` exists; `npm`
  has not been created.
- Listing Actions secret **names** and variable **names** returned HTTP 403
  `Resource not accessible by integration`. Their presence/absence is unknown.
  No secret values were requested, read, or recorded.
- Unarchiving previously returned the same integration permission error. The
  repository remains archived; an owner must restore the needed administration access.
- Local npm authentication is absent (`ENEEDAUTH`). Trusted publisher configuration
  requires the npm package owner's account; it cannot be inferred from GitHub access.
- Existing CLA terms, revision/hash, and historical signing evidence are preserved;
  actual hosted signing/enforcement remains unverified. See [Contributors](../Contributors.md).

## Release policy awaiting approval

The local `.github/release-environment.json` and branch-policy template propose
`master` only, reviewer `obartra`, and self-review allowed. Automatic approval
review rejected applying those persistent controls without approval of that exact
policy. The templates remain unapplied. This optimization pass does not bypass
that rejection or require new release credentials.

See [Release](../Release.md) for the concrete OIDC workflow and
[Release status](Release-status.md) for the remaining external steps.
