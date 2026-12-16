# Centralize Core, SDK, and PWA builds

## Purpose

Use one CLI-owned build pipeline per project type, so repository and app
`package.json` files declare intent while the CLI governs execution, failures,
and artifacts.

## Scope

These commands require QCObjects CLI `v2.8.0` or later within the compatible
`2.x` range. They run in the current project directory, take no positional
arguments, and do not install dependencies. The normative implementation is
pinned in [`src/project-build.ts`](https://github.com/QCObjects/qcobjects-cli/blob/v2.8.0/src/project-build.ts).
Core self-hosting additionally requires CLI `v2.8.1` or later, whose runtime
dependency manifest installs Core and SDK even when the invoking package is
itself named `qcobjects`.

## Package-script delegation

For the Core repository, delegate the full build to `build:core`:

```json
{
  "scripts": {
    "build": "qcobjects build:core"
  }
}
```

For the SDK repository:

```json
{
  "scripts": {
    "build": "qcobjects build:sdk"
  }
}
```

For the PWA template or a stamped end-user application:

```json
{
  "scripts": {
    "build": "qcobjects build:pwa"
  }
}
```

With the appropriate script in place, the normal npm entry point is unchanged:

```shell
npm run build
```

The release-pinned delegations are the
[Core `v2.8.2` manifest](https://github.com/QCObjects/QCObjects/blob/v2.8.2/package.json),
[SDK `v2.7.5` manifest](https://github.com/QCObjects/qcobjects-sdk/blob/v2.7.5/package.json),
and
[PWA template `v2.5.27-ts` manifest](https://github.com/QCObjects/qcobjects-new-app/blob/v2.5.27-ts/package.json).

## Pipeline contract

| Project | Sequential stages | Principal outputs |
|---|---|---|
| Core | declarations → `coverage` → TypeScript → CJS/ESM/browser bundles → declaration/type-closure/source-map post-processing | `public/cjs/index.cjs`, `public/esm/index.mjs`, `public/browser/QCObjects.js`, `public/types/index.d.ts` |
| SDK | declarations → `test` → TypeScript → CJS/ESM/browser bundles → declaration-alias post-processing | `public/cjs/index.cjs`, `public/esm/index.mjs`, `public/browser/index.js`, `public/types/index.d.ts` |
| PWA | static staging → `test` → TypeScript → static publication → CSS minification → browser JS bundles → service worker | `public/` static files, `public/css/`, `public/js/`, `public/sw.js` |

Every stage MUST finish before the next starts. Missing inputs, failed test
gates, failed bundles, and failed post-processing MUST stop the build and return
a non-zero status. Core TypeScript diagnostics are fatal. SDK and PWA retain
their legacy visible-diagnostic policy, with emit-skipped results fatal.

The PWA command MUST preserve class names during minification and MUST generate
the service worker after publishing the other assets, so its cache list reflects
the emitted files. `publish:web` in the template delegates to the same command,
preventing a separate start/Netlify pipeline.

## Verification

Inspect the installed command surface:

```shell
qcobjects --help
qcobjects build:core --help
qcobjects build:sdk --help
qcobjects build:pwa --help
```

Run the relevant build twice. Core and SDK declaration files MUST remain
byte-identical on the second run, with exactly one package-named declaration
alias. For a PWA, verify that `public/sw.js` exists and lists the published HTML,
CSS, and JavaScript assets but excludes `sw.js` itself, `node_modules/`,
certificates, shell scripts, `package*.json`, and dotfiles.

The CLI's own fixture suite MUST cover all three pipelines, missing-input and
failing-stage behavior, and the packed artifact MUST include the command modules
plus `templates/project-builders/` and `templates/pwa/sw.js` resources.
