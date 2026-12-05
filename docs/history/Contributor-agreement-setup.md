# Contributor agreement and repository setup

Archived. The project no longer asks contributors to sign an agreement, and the setup
tooling this page describes has been removed. [Contributors](../Contributors.md) says how
contributions are licensed now. The agreement text is kept in [CLA.md](CLA.md).

The `weber` algorithm came from Dan Weber (`omnisip`) in
[PR #263](https://github.com/obartra/ssim/pull/263). The
[CLA Assistant confirmation](https://github.com/obartra/ssim/pull/263#issuecomment-676586653)
states that all committers signed. This is public evidence of that check, not an
export of the private signature records. The original attribution is retained.

The hosted integration is still publicly linked to `obartra/ssim` and the
[existing individual CLA](https://gist.github.com/obartra/f50bd42db03c3f0b1d1f99faeb78c0f6).
`CLA.md` is an exact copy of gist revision
`461852c18e8502a0e6d83a18e00ebd4a0d6b2db0`, with a SHA-256 hash recorded in
`.github/cla-policy.json`. Terms have not been rewritten. Future changes to the
agreement must be deliberate; the local setup guard rejects changes to this copy.
The hosted gist is authoritative for signing and versioned signature records.

## Automatic contributor flow

1. A contributor opens a PR. Hosted CLA Assistant checks its committers and posts
   signing instructions for anyone whose signature is required.
2. Each person follows the App's link and signs using their own GitHub account.
   A PR checkbox, `Signed-off-by`, maintainer approval, or a bot's assertion does
   not substitute for their signature. Nobody signs on someone else's behalf.
3. The App updates `license/cla` on the PR head commit. A dedicated branch ruleset
   requires that status from CLA Assistant App ID `128106` before merging.
4. Existing signatures stay with the existing hosted integration. Agreement changes
   use its versioning/re-signing process. Export existing records from its owner
   dashboard before any future migration; do not invent or backfill signatures.

Use the maintained [hosted CLA Assistant](https://github.com/cla-assistant/cla-assistant),
which recommends its [GitHub App](https://github.com/apps/cla-assistant). The separate
`contributor-assistant/github-action` repository is archived; this setup does not
introduce that action or a second signature database.

## One-time owner activation

Everything below is prepared locally. No provider settings, rulesets, repository
state, or comments have been changed remotely.

The owner first restores the archived repository and installs/enables the CLA
Assistant App for `obartra/ssim`. In the hosted dashboard, retain the linked gist
and existing signatures, confirm all human contributions require signing (disable
size-based exemptions), and restrict bot exemptions to exact trusted automation
accounts actually used by the repo. Avoid wildcard human exemptions. Confirm
employer authorization where the agreement requires it.

Open a small integration test PR against the default branch and exercise the
unsigned-to-signed flow. The App should leave `license/cla` pending for an unsigned
committer and succeed after every required signature. A new unsigned co-committer
must make it pending again after a push. Service outages/missing statuses must
block merging, rather than grant an exemption.

The setup command defaults to a pure local plan:

```sh
npm run contributors -- plan
```

After linking the App, the owner can use an authenticated GitHub CLI with repository
administration permission. These commands intentionally require a real, open test PR:

```sh
npm run contributors -- verify --pr 123
npm run contributors -- apply --pr 123
```

Replace `123` with that PR number. `verify` only reads GitHub. `apply` first checks
repository identity/unarchived state, App identity, the live gist revision/content,
the test PR's target/head, and
the latest successful CLA status from `cla-assistant[bot]` with the correct signing
URL. It then creates or updates only the named repository-level CLA ruleset.
Other existing protections are left intact. An inherited or duplicate named ruleset
is rejected for owner review. No embedded PAT, privileged PR workflow, or checkout
of contributor code is involved.

The additive ruleset targets the default branch, requires PRs and the App-bound
status, and has no bypass actors. It does not impose an extra review-count policy;
existing review/CI rules continue to apply. GitHub must support active repository
rulesets for the repository's plan. Verify enforcement with the unsigned test case
before accepting outside contributions. The tool has fixture-based tests; remote
activation and the real App signing flow have not been exercised in this local task.
