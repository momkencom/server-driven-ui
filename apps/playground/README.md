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
