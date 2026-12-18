# Smart widget `componentClass` inference

## Purpose

Show how a smart widget can select a registered component class from its tag
name without repeating `componentClass` in markup. The feature is opt-in and is
available in core `v2.8.0` and later.

## Scope

This applies only to elements upgraded through `RegisterWidget` or
`RegisterWidgets`. Ordinary `<component>` and hand-written `<quick-component>`
tags keep the normal base-`Component` fallback and do not infer class names.

## Normative behavior

- `inferWidgetsComponentClassNames` MUST default to `false`. Disabled inference
  MUST leave `componentClass` absent during widget upgrade.
- Enabled inference MUST run only when the widget has no `componentClass`
  attribute.
- The widget tag MUST be converted from kebab-case to PascalCase:
  `studio-editor` → `StudioEditor`.
- The inferred class MUST already be registered when the widget element
  upgrades. If it is registered, the generated `<quick-component>` uses it;
  otherwise it uses `componentClass="Component"`.
- An explicit, non-empty `componentClass` MUST always win over inference.
- Class registration after widget upgrade MUST NOT retroactively change the
  class selected for that element.
- Acronyms are not reconstructed: `github-grid` becomes `GithubGrid`, not
  `GitHubGrid`. Use an explicit `componentClass="GitHubGrid"` for that class.

See [Core Framework § Smart widgets](../03-core-framework.md#smart-widgets-normative).
Implementation: `src/WidgetsFactory.ts` and `src/ClassFactory.ts`, pinned at
`https://github.com/QCObjects/QCObjects/blob/v2.8.0/src/WidgetsFactory.ts` and
`https://github.com/QCObjects/QCObjects/blob/v2.8.0/src/ClassFactory.ts`.

## Example

Register the class before registering the widget, and enable inference before
the widget element upgrades:

```ts
import {
  Component,
  CONFIG,
  Package,
  RegisterWidget
} from "qcobjects";

export class StudioEditor extends Component {
  name = "studio-editor";
  tplsource = "inline";
  template = `<p>{{message}}</p>`;
  data = { message: "Built by StudioEditor" };
}

Package("com.example.widgets", [StudioEditor]);

CONFIG.set("inferWidgetsComponentClassNames", true);
RegisterWidget("studio-editor");
```

The HTML does not need a `componentClass` attribute:

```html
<studio-editor></studio-editor>
```

During widget upgrade, the inferred class is already registered, so the widget
produces the equivalent of:

```html
<quick-component
  name="studio-editor"
  shadowed="true"
  componentClass="StudioEditor">
</quick-component>
```

`ComponentFactory` then builds `StudioEditor`, and the rendered message is
`Built by StudioEditor`.

### Explicit override

Inference never replaces an explicit class:

```html
<studio-editor componentClass="AlternativeEditor"></studio-editor>
```

This builds `AlternativeEditor` (which must be registered), regardless of the
inference flag.

### Base-component fallback

If the inferred class is not registered when the widget upgrades, the fallback
remains explicit and safe:

```html
<layout-basic></layout-basic>
```

With inference enabled but no registered `LayoutBasic` class, the generated
component receives `componentClass="Component"`. It can therefore continue to
load the `layout-basic` template by name instead of failing with
`LayoutBasic is undefined`.

## Verification

1. With inference disabled, `<studio-editor>` retains the pre-feature behavior:
   no `componentClass` is added during widget upgrade.
2. With inference enabled and `StudioEditor` registered before upgrade, the
   generated component has `componentClass="StudioEditor"`.
3. With inference enabled and no matching registered class, the generated
   component has `componentClass="Component"` and base-template widgets continue
   to load.
4. An explicit `componentClass` is copied unchanged in both flag modes.
5. Ordinary `<component name="studio-editor">` markup does not infer
   `StudioEditor`.
6. Core verification: `npm test` and `npm run build` pass, including the smart
   widget inference specifications.
7. Documentation verification: `python -m zensical build --strict` and the repository
   markdown link check pass.
