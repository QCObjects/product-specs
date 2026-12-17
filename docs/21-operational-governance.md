# 21 — CLI Operational Governance

## Purpose

Define how the CLI owns build and release-metadata operations without creating
circular dependencies or duplicating governance logic in Core, SDK, and the app
template.

## Scope

Applies to `qcobjects-cli`, `qcobjects` (Core), `qcobjects-sdk`, and
`qcobjectsnewapp` from CLI `v2.9.3`, Core `v2.8.4`, SDK `v2.7.7`, and app
template `v2.5.29-ts`. `create-qcobjects` and other follow-on repositories are
outside the current pilot and MUST NOT be described as adopted.

## Delegation model (normative)

The CLI repository invokes its own implementation directly. Downstream
repositories contain only thin delegation to the installed CLI.

| Repository | Build delegation | Release-metadata delegation |
|---|---|---|
| `qcobjects-cli` | Existing repository-owned TypeScript/CJS/ESM/browser build | `node ./scripts/github-release.cjs` |
| Core (`qcobjects`) | `qcobjects build:core` | `qcobjects github:release` |
| SDK (`qcobjects-sdk`) | `qcobjects build:sdk` | `qcobjects github:release` |
| App template (`qcobjectsnewapp`) | `qcobjects build:pwa` | `qcobjects github:release` |

The CLI repository-owned build includes programmatic declaration generation,
specified in [14-build-scripts-blueprint](./14-build-scripts-blueprint.md), and
fatal diagnostic gates, specified in [05-cli](./05-cli.md). Its packed-consumer
CI/publication verification is specified in
[22-ci-release-management](./22-ci-release-management.md). These build checks are
separate from `github:release`, which validates an already-published artifact.

This model has two invariants:

1. **No circular dependency.** The CLI MUST NOT invoke itself through
   `qcobjects`; it calls its own implementation directly.
2. **Single operational authority.** Validation, provenance checks, idempotence,
   and metadata creation MUST live in the CLI. Core, SDK, and the template MUST
   NOT maintain independent implementations.

The release-metadata implementation is pinned at CLI
[`src/github-release.ts`](https://github.com/QCObjects/qcobjects-cli/blob/v2.9.3/src/github-release.ts),
with the direct wrapper at
[`scripts/github-release.cjs`](https://github.com/QCObjects/qcobjects-cli/blob/v2.9.3/scripts/github-release.cjs)
and Commander registration at
[`src/cli-commands-github-release.ts`](https://github.com/QCObjects/qcobjects-cli/blob/v2.9.3/src/cli-commands-github-release.ts).
All three artifacts MUST be present in the published package.

## Command contract (normative)

```shell
qcobjects github:release [tag]
```

The command creates or verifies metadata for an existing annotated tag and its
published npm artifact. It MUST NOT bump a version, push a tag, or republish an
npm package.

- With `[tag]`, that annotated tag is used.
- Without `[tag]`, `GITHUB_REF_NAME` is used when present; otherwise the command
  resolves the annotated tag at the current `HEAD`.
- `GH_TOKEN` or existing GitHub CLI authentication is required.
- `GITHUB_REPOSITORY` identifies the repository in Actions; local runs discover
  it from the checkout.

Core, SDK, and app-template `package.json` scripts are exactly:

```json
{
  "scripts": {
    "github:release": "qcobjects github:release"
  }
}
```

The CLI repository instead uses:

```json
{
  "scripts": {
    "github:release": "node ./scripts/github-release.cjs"
  }
}
```

## Fail-closed validation (normative)

Before creating or changing metadata, the implementation MUST establish:

1. The tag is annotated and resolves to a full 40-character commit SHA.
2. Automatic tag-push execution has that SHA equal to current `main` HEAD.
3. Manual historical backfills have that SHA as an ancestor of `main`.
4. `package.json` at the tagged commit matches the tag version.
5. The exact package version exists in npm, checked through the direct
   registry-version metadata endpoint with bounded propagation retries of up to
   approximately ten minutes.
6. npm SLSA provenance for that version references `refs/tags/<tag>` and the same
   full commit SHA.

An existing GitHub Release is a no-op only when its `target_commitish` already
matches that SHA. Different existing metadata MUST produce an error and MUST NOT
be overwritten silently. Registry lookup and attestation retrieval MAY retry to
allow registry propagation; a value mismatch is a hard failure, not a retry
condition.

Release notes come from the annotated tag body. `-beta` versions are marked as
GitHub prereleases; other suffixes retain the normal release state.

## CI integration (normative)

The `release-metadata` job in each pilot repository's `npmpublish.yml` runs
only after `publish-npm` succeeds. It has `contents: write`, checks out the tag,
and calls the repository's `github:release` script.

Manual `workflow_dispatch` uses a required `tag` input and skips the build and
publish jobs. The metadata job then validates the already-published artifact,
so backfills never republish npm packages.

The anchored CLI workflow is pinned at
[`qcobjects-cli/.github/workflows/npmpublish.yml`](https://github.com/QCObjects/qcobjects-cli/blob/v2.9.3/.github/workflows/npmpublish.yml).
The downstream equivalents are pinned at Core
[`v2.8.4`](https://github.com/QCObjects/QCObjects/blob/v2.8.4/.github/workflows/npmpublish.yml),
SDK [`v2.7.7`](https://github.com/QCObjects/qcobjects-sdk/blob/v2.7.7/.github/workflows/npmpublish.yml),
and app template
[`v2.5.29-ts`](https://github.com/QCObjects/qcobjects-new-app/blob/v2.5.29-ts/.github/workflows/npmpublish.yml).

## Relationship to existing version commands

`v-patch`, `v-minor`, and `v-major` remain available for downstream apps,
libraries, handlers, templates, and manual use. The centralized metadata command
does not replace them and does not make the CLI responsible for versioning itself
through those commands. The GHW release PR and annotated-tag flow remains the
framework's delivery mechanism.

## Verification

- `qcobjects github:release --help` works from the built and packed CLI.
- The direct wrapper and compiled CJS/ESM implementations are present in the npm
  tarball.
- Unit tests cover creation, no-op idempotence, mismatched existing metadata,
  wrong `main` HEAD, ancestry rejection, lightweight tags, package-version
  mismatch, registry-version mismatch, and npm-provenance mismatch.
- Automatic tag, `main` merge commit, npm provenance `gitCommit`, and GitHub
  Release `target_commitish` all equal the same full SHA.
- Failed npm publication creates no GitHub Release; repeated metadata execution
  creates no duplicate.
