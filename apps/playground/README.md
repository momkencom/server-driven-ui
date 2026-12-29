# @momken/sdui-playground

A local browser playground for authoring and inspecting protocol v1.0 JSON documents.

## Run locally

From the repository root:

```bash
pnpm install
pnpm --filter @momken/sdui-playground dev
```

Vite prints the local development URL (normally http://localhost:5173).

## Features

- Edit JSON with immediate protocol validation using `parseUiDocument` from `@momken/sdui-core`.
- Load the maintained employee form, data grid, and dashboard fixtures.
- Preview the known component subset through a fixed, application-owned renderer allow-list.
- Switch the preview direction to automatic, RTL, or LTR.
- Copy or reset the current document.
- Inspect parser/schema errors without rendering invalid documents.

## Preview boundary

This is a development preview, not the production React runtime. Its built-in component switch is the trusted local registry. Unknown component identifiers render as inert labels. Props are assigned through DOM properties or `textContent`; document values are never interpreted as HTML. Actions are displayed as descriptors and are never executed. Inputs and buttons are disabled in the preview.

Validation limits documents to 256 KiB, 32 levels of component nesting, and 500 nodes. These are defensive playground limits, not protocol-wide limits.

The app does not make network requests for document validation or fixture loading. It does not replace server-side authorization or end-to-end accessibility testing.

## Checks

```bash
pnpm --filter @momken/sdui-playground test
pnpm --filter @momken/sdui-playground typecheck
pnpm --filter @momken/sdui-playground build
```

## Storybook

Run the trusted component/document catalog from the repository root:

```bash
pnpm --filter @momken/sdui-playground storybook
```

Create the static catalog:

```bash
pnpm --filter @momken/sdui-playground build-storybook
```

The Storybook stories render the same fixed React registry as the Playground. The toolbar
switches semantic light/dark tokens and LTR/RTL direction. The employee form, employee
grid, and operations dashboard fixtures collectively cover the currently registered
preview components. Play functions assert that preview controls remain disabled, so
declarative server actions cannot execute in the documentation environment.

A real host adapter is available at `/radix.html`. It binds the workspace primitive
catalog to the actual React and Radix packages selected by the host application. The
Storybook catalog includes interactive Checkbox, Switch, Dialog, Select, DropdownMenu,
and Tabs examples with keyboard-driven play assertions. Playwright also exercises these
components in Chromium, including dialog Escape handling, selection, menu actions, RTL,
and mobile layout.

The host owns React and Radix versions; the framework package does not bundle either.
These tests establish browser interaction coverage, not a WCAG conformance claim or a
substitute for assistive-technology testing in each consuming application.
