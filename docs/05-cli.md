# 05 — CLI (`qcobjects-cli`)

## Purpose

Specify the CLI: the developer's single entry point for scaffold, serve,
build, publish, and version — with the complete command and server catalogue,
so the CLI README and repo docs can be summarized without loss.

Sources: `qcobjects-cli` README + repo structure (`v2.8.0`); core README
§§ HTTP2 server, CLI tool.
Code pins: `https://github.com/QCObjects/qcobjects-cli/blob/v2.8.0/src/<file>.ts`.
Definitions below are authoritative.

## Scope

Repo `QCObjects/qcobjects-cli`, npm `qcobjects-cli` (`v2.8.0`).
Sources in `src/*.ts`, binaries in `bin/` (`qcobjects-cli.js`).
Node >= 22, npm >= 10; install with `npm i --legacy-peer-deps`.

## Service model (normative)

- Server settings file: `/etc/qcobjects/config.json` (service installs).
- `service qcobjects status` | `start` | `stop` | `restart`.
- Scaffold: `qcobjects create mynewapp --pwa` | `--amp`; serve via
  `qcobjects launch mynewapp` or `qcobjects-server` (serves CWD over HTTP/2
  with default config).
- Built-in command surface (`qcobjects [options] [command]`):
  `create <appname>`, `publish <appname>`, `generate-sw <appname>`,
  `launch <appname>`; `-V/--version`, `-h/--help`; per-command help via
  `qcobjects-cli [command] --help`.

## Built-in commands, handlers, and libs (normative)

The framework ships a minimal set of built-ins that are always available
without installing extra packages. All other capabilities enter via the
keyword autoload contract ([05-cli](./05-cli.md) § Handlers/plugins/commands autoload,
[16-addons](./16-addons.md)).

- **Built-in commands** — two tiers, all shipping in-repo:
  - `cli-main.ts` `choiceOption`: `create`, `publish` (STUB — logs
    `"publish is not yet implemented"`, ignores flags), `upgrade-to-enterprise`,
    `generate-sw`, `launch` (ignores its `<appname>` argument; serves CWD after
    a 5s delay). Sub-flags: `--pwa`, `--amp`, `--php`, `--custom`
    (takes a value ONLY on `create`; valueless on `publish`), `--tests`
    (accepted but silently ignored — no-op).
  - In-repo families via `cli-commands.ts`: `v-major/v-minor/v-patch/v-sync/
    v-changelog` (version), `jira`, `publish:static`, `build:typescript`
    (`build:ts`), `build:core`, `build:sdk`, `build:pwa`, `build:esbuild`
    (`build:esb`), `build:frontend-service` (`build:fs`), `build:frontend-component`
    (`build:fc`), and `github:release` (release metadata); `upgrade-to-enterprise`
    wired directly in `cli-main.ts`. `collab` is NOT a commander family — it is a
    separate binary entry (`qcobjects-collab.ts` → `collab-server.ts`).
    The two frontend package builders emit CJS + ESM + browser IIFE + type
    declarations for third-party packages consumed from npm by apps — contract in
    [20-third-party-packages](./20-third-party-packages.md).

### Centralized project builds (normative, CLI v2.8.0+)

The CLI owns the canonical Core, SDK, and PWA build pipelines. Each command
MUST run against the invoking project's current working directory, take no
positional arguments, avoid implicit dependency installation, and execute its
stages sequentially. A failed prerequisite MUST stop later stages and produce a
non-zero exit status. Implementations live in
[`src/project-build.ts`](https://github.com/QCObjects/qcobjects-cli/blob/v2.8.0/src/project-build.ts)
and are registered by
[`src/cli-commands-build-project.ts`](https://github.com/QCObjects/qcobjects-cli/blob/v2.8.0/src/cli-commands-build-project.ts).

| Command | Canonical package delegation | Owned stages and outputs |
|---|---|---|
| `qcobjects build:core` | Core `package.json`: `"build": "qcobjects build:core"` | declarations → `coverage` → TypeScript → CJS/ESM/browser bundles → Core declaration/type-closure/source-map post-processing |
| `qcobjects build:sdk` | SDK `package.json`: `"build": "qcobjects build:sdk"` | declarations → `test` → TypeScript → CJS/ESM/browser bundles → SDK declaration-alias post-processing |
| `qcobjects build:pwa` | PWA template/apps: `"build": "qcobjects build:pwa"` | static staging → `test` → TypeScript → static publication → CSS minification → browser JS bundles → `public/sw.js` |

Core declaration generation MUST preserve the public `types` closure and its
source mappings; repeated post-processing MUST be idempotent. The extracted
post-build resources MUST ship inside the CLI package under
`public/*/templates/project-builders/`, so canonical builds MUST NOT depend on
`postbuild.js` in the invoking Core or SDK checkout. PWA browser bundling MUST
retain `keepNames`, the documented externals, and the service-worker exclusion
rules.

Core TypeScript diagnostics are fatal, matching its `tsc` pipeline. SDK and PWA
retain their legacy diagnostic policy: diagnostics are visible, while an
emit-skipped result is fatal. This distinction is explicit migration behavior,
not permission to hide diagnostics. The CLI v2.9.3 fatal policy below applies to
the CLI's own build and generic/frontend commands; it does not implicitly change
the centralized SDK/PWA policy, whose strict-policy unification remains separate
build-governance work. Full command contracts and downstream package links are
in [14-build-scripts-blueprint](./14-build-scripts-blueprint.md); a usage example
is in [Examples — Centralized project builds](./examples/centralized-project-builds.md).
Release metadata delegation and its fail-closed provenance checks are specified
in [21-operational-governance](./21-operational-governance.md), with the complete
CI process in [22-ci-release-management](./22-ci-release-management.md).

### CLI package declarations and diagnostic gates (normative, CLI v2.9.3+)

The CLI's own `public/types/index.d.ts` MUST be generated from the TypeScript
source closure with `npm run build:ts-types`; the exact compiler-API emission
flow and regeneration commands are specified in
[14-build-scripts-blueprint](./14-build-scripts-blueprint.md) § CLI declaration
generation. The generated declarations are checked in and shipped, while
`npm run test:consumer-types` verifies the packed result and MUST NOT be treated
as a declaration generator.

`transpile.js`, `build:typescript` / `build:ts`, and both frontend package
builders MUST include configuration, pre-emit, and emit diagnostics. Any
`DiagnosticCategory.Error` or skipped emission is fatal; warning-only
diagnostics remain nonfatal. Frontend declaration generation uses
`declaration: true` and `emitDeclarationOnly: true`, and declaration errors MUST
stop component asset copying, package-export writes, and successful completion.
The implementations are pinned at
[`src/cli-commands-build-typescript.ts`](https://github.com/QCObjects/qcobjects-cli/blob/v2.9.3/src/cli-commands-build-typescript.ts),
[`src/cli-commands-build-frontend-service.ts`](https://github.com/QCObjects/qcobjects-cli/blob/v2.9.3/src/cli-commands-build-frontend-service.ts),
and
[`src/cli-commands-build-frontend-component.ts`](https://github.com/QCObjects/qcobjects-cli/blob/v2.9.3/src/cli-commands-build-frontend-component.ts).
Process-level valid/invalid and declaration-only fixtures are pinned at
[`spec/testsTypeScriptBuildSpec.ts`](https://github.com/QCObjects/qcobjects-cli/blob/v2.9.3/spec/testsTypeScriptBuildSpec.ts).

- **Built-in handler records** (`com.qcobjects.backend.microservice.static`):
  `defaultsettings.ts` APPENDS three static routes unconditionally (concat,
  not gated on empty `backend.routes`) at every boot:
  `^/QCObjects.js$` → core `src/QCObjects.js`,
  `^/js/packages/QCObjects-SDK.js$` → SDK `src/QCObjects-SDK.js`,
  `^/qcobjects-sdk/(.*)$` → SDK tree — all CORS `*`. The named microservice IS
  defined in this repo (`src/backend/backend-microservice-static.ts`): a
  `BackendMicroservice` subclass serving `redirect_to` targets over HTTP/2
  (`respondWithFD`) or legacy HTTP, with per-route `supported_methods` gating
  (`"*"` or case-insensitive list; absent = allowed). Use these routes for
  framework-asset serving instead of custom code.

- **Core libraries** (installed runtime dependencies and peer dependencies):
  `qcobjects` (core framework) and `qcobjects-sdk` (controllers, views,
  components, effects, cloud auth, i18n). These are NOT autoloaded — they
  are hard runtime imports and peer-compatibility requirements of every
  QCObjects app and CLI command. From
  [CLI `v2.8.1`](https://github.com/QCObjects/qcobjects-cli/blob/v2.8.1/package.json),
  their presence in both dependency classes is REQUIRED so `build:core` can start in the self-hosted
  Core repository, where peer-only installation leaves no `node_modules/qcobjects`
  for the CLI to import.

- **No other built-in handlers, libs, or commands exist.** Any additional
  capability (payment handlers, email libs, admin panels, custom commands)
  MUST enter via the autoload keyword contract (`qcobjects-handler`,
  `qcobjects-lib`, `qcobjects-command`, `qcobjects-admin-lib`) or explicit
  `require`/`import` in app code.

## Custom templates (`create --custom`, normative)

Source: `src/cli-main.ts` (`choiceOption.create`, `copyTemplate`), pinned at
`https://github.com/QCObjects/qcobjects-cli/blob/v2.8.0/src/cli-main.ts`.

- **Flags:** `create <appname>` resolves the template package by flag:
  `--amp` → `qcobjects-ecommerce-amp`, `--pwa` (or no flag) → `qcobjectsnewapp`,
  `--php` → `qcobjectsnewphp`, `--custom <templateappname>` → any npm package
  name, `--tests` → test suite. `publish` mirrors the same flags.
- **Flow (binding):** `npm init -y` → `npm i --save-dev --legacy-peer-deps
  <template>` → adopt the template's `package.json` (renamed to `<appname>`,
  version reset to `1.0.0` via direct mutation, `repository` cleared) →
  `copyTemplate()` from the installed package dir into the project (excluding
  `package.json`, `node_modules`, `.DS_Store`) → `npm uninstall <template>
  --save` + `npm install qcobjects-cli` + full `npm i --legacy-peer-deps` +
  `npm cache verify` → tail: `qcobjects-createcert`, fetch of `.gitignore`
  from GitHub, `git init`.
- **Key consequence:** the template package is scaffolding only — installed,
  copied, then UNINSTALLED. Apps MUST NOT retain a runtime dependency on their
  template package; all cohesion lives in the copied files
  (see [06-app-structure](./06-app-structure.md)).
- **Authoring custom templates:** any npm package with the app layout
  ([06-app-structure](./06-app-structure.md)) + a `package.json` works as a
  `--custom` template (`options.createCustom` is used verbatim as the npm name —
  no naming constraint is enforced by tooling). Template packages MUST carry
  `-template` as a SUFFIX by project convention (review-enforced, not
  tool-gated) — `qcobjects-<name>-template` (e.g. `qcobjects-app-template`) —
  and MUST declare the layout they stamp in their README. Kind-specific starters
  keep their kind infix: `qcobjects-handler-<name>-template`,
  `qcobjects-lib-<name>-template`, `qcobjects-command-<name>-template`.
- **Beyond apps — custom commands/libs/handlers:** `copyTemplate` copies the
  whole package dir, so `--custom` templates MAY stamp any package kind, not
  just apps: a command starter (class in a `com.qcobjects.cli.commands.*`
  package ending in `CommandHandler`, picked up by `getPluginCommandsList()` and
  constructed with `{switchCommander}`), a lib starter (`qcobjects-lib`
  keyword), or a handler starter (`qcobjects-handler` keyword, microservice
  skeleton). The stamped package then follows the autoload contract
  (§ Handlers/plugins/commands autoload) and the add-on lifecycle
  ([16-addons](./16-addons.md)). Prefer stamping starters over documenting
  manual file creation.

## Binaries (normative)

Single dispatcher: `bin/qcobjects-cli.js` serves all 10 `package.json` bin
aliases (`qco`, `qcobjects`, `qcobjects-cli`, `qcobjects-server`,
`qcobjects-http-server`, `qcobjects-http2-server`, `qcobjects-gae-server`,
`qcobjects-shell`, `qcobjects-collab`, `qcobjects-createcert`) via an
`entryMap` dispatch on the invoked basename. There are no sibling binaries.

## Servers (normative)

- Implementations: `main-http-server.ts` (HTTP legacy), `main-http2-server.ts`,
  `main-http-gae-server.ts` (App Engine), entered via `qcobjects-http-server.ts` /
  `qcobjects-http2-server.ts` / `qcobjects-gae-http-server.ts`. NOTE: the
  `qcobjects-http2-server` entrypoint picks `HTTPServer` vs `HTTP2Server` on
  `useLegacyHTTP` — it is not always HTTP/2.
- ALL behavior from `config.json`: ports (`serverPortHTTP/HTTPS`),
  `documentRoot`, `backend.routes`, TLS via `$config(domain)`-derived filenames.
- `process.env.PORT` overrides the listen port ONLY on the legacy HTTP and GAE
  servers; the default HTTP/2 `start()` ignores `PORT`.
- local `config.json` at CLI root is gitignored dev-only; its `devmode`
  gates `logger.debugEnabled`. Expansion of `$ENV(…)` placeholders is processor-applied:
  see [18-environment-variables](./18-environment-variables.md) for the full chain.
- Production recommendation: HTTP/2 server on Ubuntu 18.x+ with NodeJS 12.x+.

## Commands & internals (normative)

- Framework: Commander — `SwitchCommander` (`cli-main.ts`); in-repo families in
  `cli-commands*.ts` (build-esbuild, build-typescript, jira, publish-static,
  version) re-exported via `cli-commands.ts`; `upgrade-to-enterprise` wired
  directly in `cli-main.ts`; `collab` is a separate binary, not a family.
- Modules import `qcobjects` and use `InheritClass`, `Package()`, `Export()`,
  `CONFIG`, `logger`, `Component`, `Service` (source convention, binding).
- Plugin autodiscovery: see "Handlers/plugins/commands autoload" below.
- Entrypoints: `qcobjects-cli.ts`, `qcobjects-http{-2,}-server.ts`,
  `qcobjects-shell.ts`, `qcobjects-collab.ts`; Deno via `deno.json` + `mod.ts`.
- `createcert` generates self-signed local TLS; production MUST use external certs.

## Handlers/plugins/commands autoload (normative)

Source: `src/defaultsettings.ts` (`__load_default_settings__`, runs at CLI boot;
`__reset_settings__` re-runs it), pinned at
`https://github.com/QCObjects/qcobjects-cli/blob/v2.8.0/src/defaultsettings.ts`.

- **Scan:** `<projectPath>/package.json` `dependencies` (and `devDependencies`
  for dev commands) are read; each installed package's own `package.json`
  `keywords` are inspected (cached per package) for `qcobjects-lib`,
  `qcobjects-handler`, `qcobjects-command`. Matches are `import()`ed via
  `findPackageNodePath` resolution.
- **Flags:** master `autodiscover` OR per-type `autodiscover_libs`,
  `autodiscover_handlers`, `autodiscover_commands`. CLI built-in defaults turn
  ON `autodiscover` (`defaultsettings.ts`), so with shipped defaults ALL kinds
  — including libs — autoload with NO opt-in. `autodiscover_libs` only matters
  when an app explicitly sets master `autodiscover:false`: it re-enables libs
  alone. Production configs SHOULD set exactly the flags they need and `false`
  for the rest (least privilege: every auto-imported package runs code at boot).
- **Order/concurrency:** libs → handlers → commands → devCommands fire as four
  independent non-awaited chains — NO guaranteed order.
- **Failure semantics:** ALL FOUR chains attach warn-and-continue catches
  (including commands) — a broken `qcobjects-command` logs a warning and boot
  continues; nothing aborts boot. (The inner rethrow in `loadCommands` is
  swallowed by the outer catch.)
- **Registry:** `CONFIG.backend` publishes `libs`, `handlers`, `commands`,
  `devCommands` — possibly still EMPTY at read time (fire-and-forget loaders).
  The raw `dependencies`/  `devDependencies` name lists are NEVER published
  (their memo closures return `[]` permanently — dead code). Introspection MUST
  read the four kind keys and tolerate emptiness, never re-scan `node_modules`.
  (`backend.plugins = commands + devCommands` is also written, but races the
  fire-and-forget loaders — do not rely on it at boot.)
- **Publishing contract:** a handler/plugin/command package MUST declare its
  role in `package.json` `keywords` (`qcobjects-handler`, `qcobjects-command`,
  or `qcobjects-lib`) or it will never load, no matter the flags.

## Synced semantic versioning (normative, from CLI README)

Version lives in the `VERSION` file; commands sync it to `package.json`/git:

- `v-patch` (`1.2.3→1.2.4`), `v-minor`, `v-major` — same options:
  `--sync-git/--git` (commit+tag+push), `--sync-npm/--npm` (also `npm version`,
  implies `--git`), `--commit-msg/-m`.
- `v-sync` — adopt `git describe` (latest tag) into `VERSION` + `package.json`,
  commit, tag, push (`-m` default `Synced Version v<version>`).
- `v-changelog` — changelog from annotated tags grouped by minor → stdout
  (`v-changelog > CHANGELOG.md`).
- Typical flow: `v-patch --git --npm -m "msg"` → CI publishes → `v-changelog`.
- **Single-push rule:** `syncGit` pushes exactly once per release either way —
  with `--npm` the tag is created by `npm version` (manual `git tag -a`
  skipped), without `--npm` by `git tag -a` — then one `git push && git push
  --tags`. There is no double tag push in current code.
  GitHub Actions (tag-triggered publish) repos MUST still set
  `"postversion": "git push"` (branch only) to keep release pushes minimal.
- Tests: Jasmine 3.7 specs under `spec/`, including version parity, centralized
  project builds, release metadata, request pathnames, and real TypeScript
  command processes with valid/invalid and declaration-only fixtures; SDK mocked
  via `tsconfig.jasmine.json` mapping; `stopSpecOnExpectationFailure`,
  `failSpecWithNoExpectations`, `random:false`.
- Lint is permissive (`recommendedTypeChecked` with core `no-unsafe-*`,
  `no-explicit-any`, `no-unused-vars` off); ignores cover `**/*.js`,
  `spec/**/*`, `src/*.js`, `src/**/*.js`, `node_modules…`.
  (The `tsconfig.jasmine.json` SDK-mock mapping points at
  `spec/mocks/qcobjects-sdk.mock.ts`, which does NOT exist — dangling.)

## Verification

- Fresh `qcobjects create myapp --pwa && qcobjects-server` serves the PWA shell
  on configured ports with zero manual edits.
- `qcobjects --help` and command-specific help expose `build:core`, `build:sdk`,
  and `build:pwa`; packed-artifact fixtures prove all three CWD pipelines and
  fail-fast behavior.
- Real Core, SDK, and PWA `npm run build` delegations succeed without npm
  recursion or downstream postbuild dependencies; repeated Core/SDK declaration
  output is byte-identical.
- `npm test` (eslint + Jasmine) is green; `npm run build:ts-types` generates
  `public/types/index.d.ts` through `transpile.js`, and `npm run build` completes
  all package modalities.
- After a full build, `npm run test:consumer-types` typechecks a fresh packed
  consumer with `skipLibCheck: false` and proves packed CJS invalid/valid exit
  codes. Invalid source and declaration-only fixtures fail without later-stage
  success; valid frontend service/component fixtures emit all four artifacts.
- `v-patch --git` (no `--npm`) produces exactly one tag push via `git tag -a`
  (single push, no duplicate CI).
