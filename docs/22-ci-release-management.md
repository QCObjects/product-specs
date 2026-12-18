# 22 — CI Process and Release Management

## Purpose

Describe the complete CI-anchored process for integrating changes, publishing
npm packages, and synchronizing GitHub Release metadata. This document separates
manual guidance from the executable workflow contracts in the repositories.

## Scope

Applies to Core, SDK, CLI, and the app template on the release lines listed in
[21-operational-governance](./21-operational-governance.md), plus the docs-only
workflow distinctions in this product-specs repository. `create-qcobjects` is
not part of the release-metadata pilot.

## Guidance versus executable contracts (normative)

The [GHW skill repository](https://github.com/agentic-framework-skills/GHW) is a
reference for manual Git workflow only: topic branches, PRs, no rebase, and
annotated SemVer tags. It is not the authority for CI behavior.

The authoritative automation is the checked-in `.github/workflows/*.yml` in each
repository. When a manual runbook and a workflow differ, the pinned workflow is
the executable truth and the runbook MUST be corrected rather than bypassed.

## Workflow inventory (normative)

| Workflow | Repository role | Executable responsibility |
|---|---|---|
| `open-pr-to-development.yml` | CLI and other repositories where present | Opens integration PRs from topic branches into `development`; it is not a release mechanism |
| `main-pr-source.yml` | Branch protection where present | Requires PRs to `main` to originate from `development` |
| `ci.yml` | CLI | Runs lint, Jasmine, packed-consumer type-surface verification, and full-history secret scanning on integration changes |
| `codeql-analysis.yml` | Package repositories | Runs code-security analysis; failures block the affected change |
| `npmpublish.yml` | Core, SDK, CLI, app template | Builds and tests the tag, publishes with OIDC provenance, then synchronizes release metadata |
| `docs.yml` | product-specs | Checks links, raw HTML URL rules, schemas, and strict Zensical plus Material rollback builds |
| `pages.yml` | product-specs | Deploys the documentation site from `main`; it is not an npm publication |
| `static.yml` | Repositories where present | Deploys static content and is separate from npm provenance |

Workspace-scaffolding workflows MUST NOT be assumed to exist in every
subrepository. Each repository owns its workflow definitions.

## Documentation builder (normative, product-specs v1.4.0+)

Product-specs uses `zensical==0.1.7` for production documentation builds. The
shared `mkdocs.yml` retains `theme.variant: classic` and `strict: true`, so
`python -m zensical build --strict` is the production command while
`mkdocs build --strict` remains a rollback check with
`mkdocs-material==9.5.34`. `mkdocs.yml` is a compatibility format, not a
requirement to migrate to MkDocs 2.0.

The `docs.yml` workflow MUST run both builders. The `pages.yml` workflow MUST use
Zensical for deployment. Read the Docs MUST use an explicit `build.jobs` pipeline
that installs `docs/requirements.txt`, runs `python -m zensical build --strict`,
and copies `site/` into `$READTHEDOCS_OUTPUT/html`. Production dependencies live in
`docs/requirements.txt`; rollback-only dependencies live in
`docs/requirements-mkdocs.txt`.

Browser Mermaid rendering, site search, Read the Docs output, and GitHub Pages
behavior are cutover acceptance checks. A successful static build alone is not
sufficient evidence of a complete migration.

## Integration and release sequence (normative)

### 1. Integration PR

Work starts on a `feature/*`, `fix/*`, or `bugfix/*` topic branch from
`development`. The branch is pushed and a PR targets `development`. Required CI
MUST pass before merge. No direct version-commit push to `main` or `development`
is part of this process.

### 2. Release preparation PR

Version-bearing files (`VERSION`, `package.json`, applicable lockfiles, and
`CHANGELOG.md`) are updated on a release topic branch and reviewed through a PR
into `development`. Tests and build artifacts are regenerated as required by the
repository, without committing compiler-only `build/` churn.

### 3. Release PR to `main`

A separate PR promotes `development` to `main`. Branch-source checks and required
CI pass before the release merge. This is the release gate; it is not replaced by
an automatic version-bump workflow.

### 4. Annotated version tag

An annotated `vMAJOR.MINOR.PATCH[-suffix]` tag is created on the exact `main`
merge commit and pushed. The tag identifies the release artifact; it is not a
lightweight moving pointer and is not recreated when publication fails. A failed
publication requires a new patch version and a new release PR.

### 5. Build and npm publication

The tag-triggered `build` job checks out the tag, installs dependencies, builds,
and tests. `publish-npm` then rebuilds from the tag and publishes with npm OIDC
trusted publishing (`id-token: write`), never a long-lived `NPM_TOKEN`.

For CLI v2.9.3, both jobs run `npm run test:consumer-types` after their build;
the second invocation gates the exact publish-job workspace immediately before
`npm publish`. The probe packs a local tarball, installs it into a fresh consumer
without repository `paths`, typechecks with `skipLibCheck: false`, and verifies
packed CJS `build:typescript` invalid/valid exit codes. It uses temporary
directories and never publishes. A failed probe blocks npm publication and
release metadata. The executable contract is pinned at
[`scripts/test-consumer-types.cjs`](https://github.com/QCObjects/qcobjects-cli/blob/v2.9.3/scripts/test-consumer-types.cjs).

Dist-tag routing is:

| Tag form | npm dist-tag | GitHub prerelease flag from the metadata command |
|---|---|---|
| `vX.Y.Z-beta` | `beta` | `true` |
| `vX.Y.Z-lts` | `lts` | `false` |
| Any other `vX.Y.Z` form, including `-ts` | `latest` | `false` |

A failed build or publication creates no GitHub Release.

### 6. Release metadata

After `publish-npm` succeeds, `release-metadata` validates the annotated tag,
`main`, package version, and npm provenance before creating the GitHub Release.
The required identity is:

```text
annotated tag commit
= main release commit
= npm provenance gitCommit
= GitHub Release target_commitish
```

Equivalent existing releases are no-ops. Different existing metadata fails
loudly instead of being overwritten. Release notes come from the annotated tag.

The CLI implementation and workflow are pinned at
[`v2.9.3`](https://github.com/QCObjects/qcobjects-cli/blob/v2.9.3/.github/workflows/npmpublish.yml).
The downstream workflow contracts are pinned at Core
[`v2.8.4`](https://github.com/QCObjects/QCObjects/blob/v2.8.4/.github/workflows/npmpublish.yml),
SDK [`v2.7.7`](https://github.com/QCObjects/qcobjects-sdk/blob/v2.7.7/.github/workflows/npmpublish.yml),
and app template
[`v2.5.29-ts`](https://github.com/QCObjects/qcobjects-new-app/blob/v2.5.29-ts/.github/workflows/npmpublish.yml).
Delegation follows [21-operational-governance](./21-operational-governance.md).

## Manual backfill (normative)

`workflow_dispatch` accepts a required `tag` input. It skips the build and
publish jobs, so it cannot republish an existing npm version. The metadata job
then:

1. resolves the annotated tag to its full commit SHA;
2. requires that commit to be an ancestor of `main`;
3. verifies the exact npm version and its provenance commit;
4. creates missing metadata or no-ops when equivalent metadata exists.

This is the supported replacement for manually calling `gh release create`.
Historical releases with different metadata are errors to review, not silent
rewrites.

## Failure semantics (normative)

| Condition | Required outcome |
|---|---|
| Integration or release-prep CI fails | Do not merge the affected PR |
| Tag build or test fails | `publish-npm` and `release-metadata` do not run |
| CLI packed-consumer typecheck or packed CJS smoke check fails | The affected job fails; npm publication and release metadata do not proceed |
| npm publish fails | No GitHub Release is created; publish a new patch release after correction |
| Tag is not on current `main` HEAD for automatic execution | Fail without creating metadata |
| Backfill tag is outside `main` ancestry | Fail without creating metadata |
| `package.json` version differs from the tag | Fail without creating metadata |
| npm version is missing or provenance names another commit | Fail without creating metadata |
| Equivalent GitHub Release exists | No-op; no duplicate |
| Existing GitHub Release has different metadata | Fail; do not overwrite silently |
| Registry is propagating a just-published version | Retry lookup/attestation for up to approximately ten minutes, then fail honestly |

## Repository-specific boundaries (normative)

- CLI uses `node ./scripts/github-release.cjs`; Core, SDK, and the app template
  use `qcobjects github:release`, avoiding self-invocation and duplicate logic.
- `v-patch`/`v-minor`/`v-major` remain manual downstream versioning commands.
- `create-qcobjects` is not claimed as adopted by the release-metadata pilot.
- product-specs has documentation CI and Pages deployment, not npm provenance;
  it MUST NOT be represented as using the package metadata job.
- `QuickCorp` repositories are historical only and MUST NOT receive workflows,
  PRs, tags, or releases.

## Verification

- Every shipped tag has a successful build/test and npm OIDC publication before
  metadata creation.
- CLI packed-consumer verification passes in CI and after the final publish-job
  rebuild with `skipLibCheck: false`; packed CJS rejects invalid source and
  accepts valid source before publication.
- Registry version, tag version, and `package.json` version agree.
- npm provenance and GitHub Release `target_commitish` name the tagged full SHA.
- A repeated metadata run is a no-op, and a failed npm publication creates no
  release.
- Manual backfill does not invoke `npm publish`.
- All pinned workflow links resolve, and product-specs links, schemas, strict
  Zensical and Material rollback builds, and Read the Docs checks pass.
