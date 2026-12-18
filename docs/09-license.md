# 09 — License

## Purpose

Record the current licensing position for maintained QCObjects distributions,
the completed LGPL-to-MIT migration, and the boundaries of FOSSA license
verification. Legal advice and security-vulnerability assessment are out of
scope for this document.

## Scope

Applies to the maintained Core, SDK, CLI, app-template, and product-specs
releases listed below. Pre-migration tags and `QuickCorp` repositories are
historical records, not descriptions of the current maintained line. Optional
packages are covered only when their installation is explicitly discussed.

## Current position (normative, verified 2026-12-18)

The maintained distribution line is **MIT**. The migration is not a future
v3.0-only objective: the following current v2.x releases already ship MIT license
text and package metadata.

| Project | Current release and release-pinned evidence | FOSSA license status at verification |
|---|---|---|
| Core (`qcobjects`) | `2.8.5` — [`LICENSE.txt`](https://github.com/QCObjects/QCObjects/blob/v2.8.5/LICENSE.txt), [`package.json`](https://github.com/QCObjects/QCObjects/blob/v2.8.5/package.json) | [0 unresolved licensing issues](https://app.fossa.com/projects/git%2Bgithub.com%2FQCObjects%2FQCObjects?utm_source=share_link) |
| SDK (`qcobjects-sdk`) | `2.7.8` — [`LICENSE.txt`](https://github.com/QCObjects/qcobjects-sdk/blob/v2.7.8/LICENSE.txt), [`package.json`](https://github.com/QCObjects/qcobjects-sdk/blob/v2.7.8/package.json) | [0 unresolved licensing issues](https://app.fossa.com/projects/git%2Bgithub.com%2FQCObjects%2Fqcobjects-sdk?utm_source=share_link) |
| CLI (`qcobjects-cli`) | `2.9.4` — [`LICENSE.txt`](https://github.com/QCObjects/qcobjects-cli/blob/v2.9.4/LICENSE.txt), [`package.json`](https://github.com/QCObjects/qcobjects-cli/blob/v2.9.4/package.json) | [0 unresolved licensing issues](https://app.fossa.com/projects/git%2Bgithub.com%2FQCObjects%2Fqcobjects-cli?utm_source=share_link) |
| App template (`qcobjectsnewapp`) | `2.5.30-ts` — [`LICENSE.txt`](https://github.com/QCObjects/qcobjects-new-app/blob/v2.5.30-ts/LICENSE.txt), [`package.json`](https://github.com/QCObjects/qcobjects-new-app/blob/v2.5.30-ts/package.json) | [0 unresolved licensing issues](https://app.fossa.com/projects/git%2Bgithub.com%2FQCObjects%2Fqcobjects-new-app?utm_source=share_link) |
| Product specs | `1.3.2` — [`LICENSE`](https://github.com/QCObjects/product-specs/blob/v1.3.2/LICENSE); documentation, not an npm package | [0 unresolved licensing issues](https://app.fossa.com/projects/git%2Bgithub.com%2FQCObjects%2Fproduct-specs?utm_source=share_link) |

These are point-in-time results for the analyzed release revisions. Live FOSSA
badges and project pages are the authority for later scans; the release-pinned
links are the authority for the license text and package metadata above. A zero
FOSSA licensing count is not a security audit or a claim that every optional
third-party package has the same license.

Generated source files on the maintained line MUST retain the MIT header and a
canonical `QCObjects` organization URL. New stale `QuickCorp` FOSSA targets or
pre-migration LGPL headers MUST NOT be introduced into maintained sources.

## Default distribution and optional tooling (normative)

### Admin is opt-in

The default `qcobjectsnewapp@2.5.30-ts` template does not install `qcobjects-admin`
or `qcobjects-admin-lib-db-sqlite3`. The existing UI hides Admin controls when
`/admin` is unavailable, so no Admin environment variables are required for the
default application.

Users who enable Admin MUST review the obligations of the versions they select.
At the 2026-12-17 review, `qcobjects-admin@1.0.1` and
`qcobjects-admin-lib-db-sqlite3@0.0.25` declared `LGPL-3.0-or-later`. Those
optional packages MUST NOT be described as MIT or included silently in the
default dependency set. The SQLite driver can also require a native build
toolchain. The supported opt-in flow and license warning are pinned at
[`README.md` § Optional Admin module](https://github.com/QCObjects/qcobjects-new-app/blob/v2.5.30-ts/README.md#optional-admin-module).

### Lighthouse is on-demand

Lighthouse is not a default template dependency. `npm run lighthouse` invokes
`npx --yes lighthouse@12.8.2`, so its dependency chain is downloaded only when
the audit is requested. The command, output behavior, and opt-in boundary are
pinned at
[`README.md` § On-demand Lighthouse audit](https://github.com/QCObjects/qcobjects-new-app/blob/v2.5.30-ts/README.md#on-demand-lighthouse-audit).

Optional installations and on-demand downloads can change the license posture
of the resulting workspace. They MUST be reviewed independently rather than
using the default template's clean FOSSA result as a blanket conclusion.

The default-dependency regressions are pinned at
[`spec/testsSpec.js`](https://github.com/QCObjects/qcobjects-new-app/blob/v2.5.30-ts/spec/testsSpec.js).
They cover the Admin package, SQLite driver, Lighthouse, and both dependencies
that carried unknown-license markers during the review.

## Historical migration and v3.0 continuity (normative)

- Pre-migration v2.x archive tags retain their original LGPL headers and package
  metadata. History MUST NOT be rewritten, and backports MUST NOT relicense an
  archived line.
- A repository migrating to MIT MUST update `LICENSE.txt`, `package.json`,
  source headers, and `CHANGELOG.md` in the same release. Partial states MUST
  NOT ship.
- The v3.0 track and new repositories MUST remain MIT from day one; the current
  v2.x MIT releases are valid precedent, not an exception reserved for v3.0.
- CI SHOULD reject stale pre-migration headers and stale organization-specific
  FOSSA links on maintained branches.
- Code of conduct and contribution requirements are separate obligations and
  MUST NOT be inferred from, or dismissed by, a clean license scan.

## Verification

- Current registry metadata reports `MIT` for all four packages:

```shell
npm view qcobjects@2.8.5 license
npm view qcobjects-sdk@2.7.8 license
npm view qcobjects-cli@2.9.4 license
npm view qcobjectsnewapp@2.5.30-ts license
```

- `grep -ri "lesser general public" --include="*.ts" src/` returns empty on a
  maintained post-migration checkout; historical archive checkouts are excluded.
- All five releases' pinned evidence links resolve, and their current FOSSA
  projects report zero unresolved licensing issues.
- The full new-app suite passes (8 specs, 0 failures), including the two
  dependency-contract regressions, and its default lockfile contains no Admin,
  SQLite, Lighthouse, `parse-cache-control`, or `import-in-the-middle` entries.
- Product-specs link checks, schemas, strict documentation builds, and Read the
  Docs pass.
