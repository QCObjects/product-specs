# Examples library

## Purpose

Find focused, copyable examples by task instead of scanning the complete
framework specifications. Each page links back to the normative contract it
demonstrates.

## Start with a task

<div class="doc-grid">
  <a class="doc-card" href="npm-install/">
    <span class="doc-card__kicker">Install</span>
    <strong>Install QCObjects packages</strong>
    <span class="doc-card__description">Package names and installation commands for the ecosystem.</span>
  </a>
  <a class="doc-card" href="npx-create-app/">
    <span class="doc-card__kicker">Scaffold</span>
    <strong>Create a new app</strong>
    <span class="doc-card__description">Generate an application with the QCObjects CLI.</span>
  </a>
  <a class="doc-card" href="centralized-project-builds/">
    <span class="doc-card__kicker">Build</span>
    <strong>Centralize project builds</strong>
    <span class="doc-card__description">Delegate Core, SDK, and PWA builds to the CLI's governed pipelines.</span>
  </a>
  <a class="doc-card" href="smart-widget-component-class-inference/">
    <span class="doc-card__kicker">Smart widgets</span>
    <strong>Infer a component class</strong>
    <span class="doc-card__description">Opt into tag-to-class inference while preserving explicit overrides and base components.</span>
  </a>
</div>

## All examples

| Category | Example | What it demonstrates |
|---|---|---|
| Getting started | [Install Packages](npm-install.md) | Installing QCObjects packages |
| Getting started | [Scaffold an App](npx-create-app.md) | Creating an app with the CLI |
| Build governance | [Centralized Project Builds](centralized-project-builds.md) | Core, SDK, and PWA package-script delegation |
| Getting started | [Code Animation Rig](code-animation-rig.md) | Replaying and inspecting animated examples |
| Components and widgets | [Complex Inline Components](complex-inline-components.md) | Inline component templates |
| Components and widgets | [Create 10 Divs](create-10-divs.md) | Repetition and dynamic markup |
| Components and widgets | [Dynamic Shadowed Card](dynamic-shadowed-card.md) | Shadow-DOM component behavior |
| Components and widgets | [Layout-Basic Tag](layout-basic-tag.md) | Base layout widget usage |
| Components and widgets | [Product Card](product-card-component.md) | Component structure and data binding |
| Components and widgets | [Smart Widget Class Inference](smart-widget-component-class-inference.md) | Opt-in `componentClass` inference |
| Components and widgets | [Cube Splashscreen](splashscreen-cube.md) | Splash-screen components |
| Templates and navigation | [Appbar Template](appbar-component-template.md) | Appbar composition |
| Templates and navigation | [Menu-Option Template](menu-option-template.md) | Menu options |
| Templates and navigation | [Nav Template](nav-component-template.md) | Navigation components |
| Templates and navigation | [Products Grid](products-grid-template.md) | Grid templates and mappings |
| Templates and navigation | [Template Content](template-content.md) | Template composition |
| Templates and navigation | [Topmenu Mapper](topmenu-mapper.md) | Mapping top-menu entries |
| Services and data | [Dynamic Promise Packages](dynamic-promise-packages.md) | Promise-based package loading |
| Services and data | [Microservice API](microservice-api.md) | Backend microservice exposure |
| Services and data | [Product Service](product-service.md) | Service definitions and consumption |

## Scope and verification

These pages are examples, not replacements for the specifications. Normative
requirements remain in the linked spec documents. The Examples navigation MUST
include this overview before individual examples, and every example link MUST
remain valid under `python -m zensical build --strict` and the repository markdown link
check.
