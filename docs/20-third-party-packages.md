# 20 — Third-Party Frontend Packages (npm)

## Purpose

Define the contract for **frontend packages that third parties publish to npm and
apps consume by import** — the frontend service packages (data access) and the
frontend component packages (UI). The contract covers the package layout, the
`exports` map, the peer-dependency rule, the build commands, the publishing flow,
and — normative — how an app MUST import such a package so the classes end up in
the browser bundle and resolve through `ClassFactory()`.

Definitions below are authoritative.

## Scope

Browser-side packages published to npm: frontend **service** packages and frontend
**component** packages. Backend microservice packages (`qcobjects-handler`
add-ons) are OUT of scope — they are catalogued in
[16-addons](./16-addons.md). App-internal `src/js/packages/` modules are OUT of
scope — see [06-app-structure](./06-app-structure.md).

Reference implementations (pins):

| Package | Version | Pin |
|---|---|---|
| `@qcobjects/qcobjects-service-github` | `1.0.7` | `https://github.com/QCObjects/qcobjects-service-github/blob/v1.0.7/src/ts/org.qcobjects.services.github.ts` |
| `qcobjects-openai-api` (`/components` subpath) | `1.0.14` | `https://github.com/QCObjects/qcobjects-openai-api/blob/v1.0.14/src/static/js/packages/components/index.ts` |
| `qcobjects-new-app` (consumer) | `2.5.25-ts` | `https://github.com/QCObjects/qcobjects-new-app/blob/v2.5.25-ts/src/js/packages/org.quickcorp.custom.ts` |
| `qcobjects-cli` (build commands) | `2.7.14` | `https://github.com/QCObjects/qcobjects-cli/blob/v2.7.14/src/cli-commands-build-frontend-component.ts` |

## Package kinds (normative)

| Kind | Ships | Built by | Consumed as |
|---|---|---|---|
| Frontend **service** package | `Service` / `JSONService` subclasses that call third-party HTTP APIs from the browser | `qcobjects build:frontend-service <configFile>` (alias `build:fs`) | `import "@scope/pkg";` for registration, or named imports for direct use |
| Frontend **component** package | `Component` subclasses (+ optional controllers, effects, models), static assets, and MAYBE a pre-instantiated singleton | `qcobjects build:frontend-component <configFile>` (alias `build:fc`) | same, plus `import pkg from "@scope/pkg";` for the singleton |

- A frontend package MUST NOT ship a backend route. Packages that need
  server-side secrets MUST expose a same-origin backend microservice instead
  ([19-secrets-and-api-settings](./19-secrets-and-api-settings.md)).
- A frontend package MUST NOT perform network calls at import time; the service
  classes MUST be inert until `serviceLoader()` runs.

## Repository and release model (normative)

- The package MUST be an independent repository following the unified pipeline:
  topic branch → PR into `development` → PR `development` → `main` → annotated
  SemVer tag on `main` ([08-ci-conventions](./08-ci-conventions.md)).
- The release tag MUST trigger the npm publish through **OIDC trusted
  publishing** (no long-lived `NPM_TOKEN`): the `npmjs.org` organization trusts
  `https://token.actions.githubusercontent.com` with subject
  `repo:<owner>/<repo>:*`. The publish MUST carry provenance.
- The package version MUST be kept in sync across `package.json`, `package-lock.json`,
  and the `VERSION` file.
- The package MUST ship a `README.md` that documents the install command, the
  import statements, the exported classes, and the response shapes.

## Package layout (normative)

```
my-component-package/
├── package.json              # exports map, peerDependencies, files
├── tsconfig.json             # compile config (rootDir "src", outDir "public/cjs")
├── tsconfig.d.json           # declarations config (outDir "public/types")
├── README.md
├── spec/                     # jasmine specs (class shape, registration, headers)
└── src/
    ├── index.ts              # entry point: re-export every public class
    ├── ts/
    │   └── org.qcobjects.ui.components.<name>.ts
    └── assets/               # optional: css/img, copied to public/assets
```

- `src/index.ts` MUST re-export every class the package intends apps to use.
- Build output (`public/`) is generated; it MUST be published to npm and MAY be
  committed only if the repository tracks artifacts by convention (the CLI does).
- `src/assets/` is OPTIONAL; when present the component build copies it to
  `public/assets/` so the published package carries its styles and images.

## `package.json` contract (normative)

```json
{
  "name": "@scope/my-component-package",
  "version": "1.0.0",
  "type": "commonjs",
  "main": "public/cjs/index.cjs",
  "module": "public/esm/index.mjs",
  "types": "public/types/index.d.ts",
  "exports": {
    ".": {
      "types": "./public/types/index.d.ts",
      "import": "./public/esm/index.mjs",
      "require": "./public/cjs/index.cjs"
    },
    "./assets/*": "./public/assets/*",
    "./package.json": "./package.json"
  },
  "peerDependencies": {
    "qcobjects": ">=2.7.0 <3.0.0"
  },
  "files": ["public", "README.md"]
}
```

- The `exports` map MUST expose `types`, `import`, and `require` for the package
  root. `main`, `module`, and `types` MUST mirror it for legacy resolvers.
- The package MUST NOT declare a `browser` field pointing at the IIFE bundle.
  Bundlers resolve `browser` before `exports`; an IIFE global is not an
  importable module, and the app then fails with a constructor/`default` error at
  runtime. The browser bundle stays a build artifact, reachable through the
  `exports` map only when a subpath is explicitly published.
- Subpath exports (`./assets/*`, `./components`) are RECOMMENDED for packages
  that expose more than one surface (see `qcobjects-openai-api/components`).
- `qcobjects` MUST be a **peer dependency** and MUST NOT appear in
  `dependencies`. `qcobjects-sdk` MUST be a peer dependency too when the package
  imports it.

## Peer-dependency rule (normative)

- The emitted CJS, ESM, and browser bundles MUST keep `qcobjects` (and every
  declared peer dependency) **external**. The package never bundles the
  framework.
- The consuming app bundles the framework exactly once. A package that embeds
  its own copy of `qcobjects` produces a second class registry: `ClassFactory()`
  resolves against the app's registry while the package's classes extend the
  bundled copy, so `instanceof` checks and component lookups fail at runtime.

## Source conventions (normative)

```typescript
import { Component, Package } from "qcobjects";

export class MyComponent extends Component {
  tplsource = "inline";
  shadowed = true;
  template = `<style>:host{display:block}</style><div class="my-card">{{title}}</div>`;

  constructor(o: any) {
    o.name = "my-card";
    super(o);
  }
}

Package("com.qcobjects.ui.components.mycard", [MyComponent]);

export default { MyComponent };
```

- Every public class MUST be exported and MUST be registered with `Package()`,
  so `ClassFactory()` resolves it by class name at runtime.
- A component package SHOULD export a default object holding a
  pre-instantiated singleton and imperative helpers, following
  [16-addons](./16-addons.md) § Singleton consumption.
- Service classes MUST drop the `charset` header for cross-origin APIs
  (`delete this.headers.charset` in the constructor), otherwise the browser
  issues a CORS preflight that the API rejects.

## Build commands (normative)

| Command | Output | Notes |
|---|---|---|
| `qcobjects build:frontend-service <configFile>` (`build:fs`) | `public/cjs/index.cjs`, `public/esm/index.mjs`, `public/browser/index.js`, `public/types/index.d.ts` | `qcobjects` external |
| `qcobjects build:frontend-component <configFile>` (`build:fc`) | same, plus `public/assets/` from `src/assets/` | options: `--assets <dir>`, `--global-name <name>`, `--write-exports` |

- `--write-exports` writes the `exports` map above into `package.json` and
  removes a `browser` field pointing at the IIFE bundle.
- The browser (IIFE) bundle global defaults to `QCObjectsComponent` for component
  packages and `QCObjectsService` for service packages; `--global-name`
  overrides it.
- Both builders generate declarations programmatically: initial TypeScript
  compilation uses `ts.createProgram(...)` and `program.emit()`, then a separate
  declaration program emits with `declaration: true`, `emitDeclarationOnly: true`,
  and `outDir: "public/types"`. The declaration file is therefore derived from
  package sources, not maintained as an independent handwritten API.
- From CLI v2.9.3, configuration, pre-emit, and emit `Error` diagnostics or
  skipped emission MUST fail both compilation and declaration generation.
  Compilation errors stop bundling; declaration errors stop component asset
  copying, `--write-exports` package changes, and successful completion.
  Warning-only diagnostics remain nonfatal. Implementations are pinned at
  [`build:frontend-service`](https://github.com/QCObjects/qcobjects-cli/blob/v2.9.3/src/cli-commands-build-frontend-service.ts)
  and
  [`build:frontend-component`](https://github.com/QCObjects/qcobjects-cli/blob/v2.9.3/src/cli-commands-build-frontend-component.ts).

## App consumption contract (normative)

### 1. Dependency placement

- The package MUST be installed in the app's **`dependencies`**, never in
  `devDependencies`: the app bundler resolves it from `node_modules` when it
  builds the browser bundle.

```bash
npm i @scope/my-component-package
```

### 2. Import once from the app entry point

- The app MUST import the package from its package entry point (the file that
  the app bundles, e.g. `src/js/packages/org.quickcorp.custom.ts`), exactly once.
- The import MUST be a side-effect import when the app resolves the classes by
  name (it triggers the `Package()` registration):

```typescript
import "@scope/my-component-package";
```

- The app MAY import named exports when it instantiates the classes itself:

```typescript
import { MyComponent } from "@scope/my-component-package";
```

- The app MAY import the default export to consume a pre-instantiated singleton:

```typescript
import myComponents from "@scope/my-component-package";
```

### 3. Binding by class name

- SDK components (`ListComponent`, `GridComponent`, `SliderComponent`, ...) read
  the `serviceClass` attribute and resolve it with `ClassFactory()`. Because the
  side-effect import registered the classes globally, the plain class name is
  enough:

```html
<my-grid componentClass="MyGrid" serviceClass="GitHubTagService" response-to="data"></my-grid>
```

- Apps MUST resolve classes by **class name**, not by package namespace:
  `ClassFactory("com.qcobjects.services.github")` returns the LAST class
  registered in that namespace, not the requested one.

### 4. Bundling rules

- The app's bundler MUST NOT externalize the package: the classes MUST be part
  of the app bundle. Externalizing it is the single most common cause of
  "`ClassFactory` is undefined" or "constructor is not a function" at runtime.
- The app's bundler MUST NOT externalize `qcobjects` either — the framework is
  bundled by the app, once, and the package expects it from the app's bundle.

### 5. Service worker

- The app MUST regenerate its service worker (`qcobjects generate-sw`) after
  adding or removing a packaged module. A precache entry pointing at a removed
  local module produces a 404 on the first offline load.

### 6. Verification

- The app bundle MUST contain the package classes, and the source map MUST list
  the package sources:

```bash
grep -c "MyComponent" public/js/packages/org.quickcorp.custom.js
python3 -c "import json; d=json.load(open('public/js/packages/org.quickcorp.custom.js.map')); \
print([s for s in d['sources'] if 'my-component-package' in s])"
```

## Anti-patterns (normative)

| Anti-pattern | Symptom | Rule |
|---|---|---|
| Package in `devDependencies` | Module not found at runtime; missing classes in the bundle | Runtime dependency |
| Package externalized by the app bundler | Classes absent from the bundle; `ClassFactory` throws | The app bundles the package |
| `browser` field pointing at the IIFE bundle | `import` yields a global; "not a constructor" / "no default export" | `exports` map only |
| Package bundles `qcobjects` | Two class registries; `ClassFactory` and `instanceof` mismatch | Peer dependency, external in the bundle |
| Vendored copy of the package source inside the app | Two copies drift; upstream fixes never reach the app | Consume from npm |
| Stale service-worker precache entry | 404 for the removed module on the first offline load | Regenerate the service worker |
| `charset` header left on a cross-origin request | CORS preflight failure | Delete `headers.charset` |
| Class used by name without importing the package | `ClassFactory` cannot resolve it | Import the package once, app-side |

## Verification

- A reference frontend service package builds with
  `qcobjects build:frontend-service tsconfig.json` and publishes an `exports`
  map with `types`/`import`/`require`.
- A reference frontend component package builds with
  `qcobjects build:frontend-component tsconfig.json --write-exports`, copies
  `src/assets/` into `public/assets/`, and its `package.json` has no `browser`
  field.
- Valid service/component fixtures emit CJS, ESM, browser, and generated
  declaration artifacts. A declaration-only `TS4094` fixture exits nonzero for
  both builders, with no component asset copy or success result.
- Source ordering places `--write-exports` after the fatal declaration gate, so
  a declaration failure cannot rewrite the component package's exports map.
- A consuming app installs the package in `dependencies`, imports it once from
  its entry point, and its bundle contains the package classes with `qcobjects`
  bundled exactly once.
- `npx --yes markdown-link-check docs/*.md README.md AGENTS.md` passes.
