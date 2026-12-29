# Interactive Playground

The local browser playground is a safe authoring and inspection surface for protocol v1.0 documents. It is a development tool, not a production authorization boundary.

## Run

From the repository root:

```bash
pnpm install
pnpm --filter @momken/sdui-playground dev
```

See [the playground app guide](../../apps/playground/README.md) for feature and security details.

## Current workflow

1. Select one of the maintained examples or paste/edit a JSON UI document.
2. The editor parses JSON and validates it through `parseUiDocument` from `@momken/sdui-core` on every change.
3. Inspect parser/schema errors; invalid documents are not rendered.
4. Preview the known component subset through the fixed, application-owned renderer allow-list.
5. Switch direction between the document default, Arabic RTL, and English LTR.
6. Copy or reset the current JSON document.

## Security requirements

- Never use `eval`, `Function`, dynamic imports derived from a document, HTML injection, or server-supplied component implementations.
- Never create a component registry from document contents. The preview's component allow-list is hard-coded in trusted application code.
- Never execute actions. Action descriptors remain inert data.
- Do not send documents to a remote service. Editing, validation, and fixture loading work locally without network access.
- Enforce document size, nesting depth, and node-count limits before schema parsing/rendering.
- Render untrusted values through DOM text APIs; never interpret document values as HTML or event handlers.
- Preview visibility, disabled state, and client validation are not authorization controls.

## Maintained examples

- `employee-form.json`: Arabic RTL employee form.
- `data-grid.json`: English LTR employee data grid.
- `dashboard.json`: Arabic RTL dashboard.

## Acceptance criteria

- [x] Define the playground workflow and security boundary.
- [x] Add reusable protocol v1.0 JSON examples for forms, data grids, and dashboards.
- [x] Add the runnable browser editor with live protocol validation.
- [x] Add safe preview backed by a fixed trusted component allow-list.
- [x] Add Arabic RTL and English LTR preview controls.
- [x] Add unit tests for invalid JSON, schema errors, and defensive document bounds.
- [x] Verify install, formatting, typecheck, tests, and builds in CI run `52413508205`.
- [x] Add Playwright browser tests for valid RTL rendering, invalid JSON clearing, untrusted component isolation, inert actions, and responsive desktop/mobile layout.
- [ ] Add Storybook with documented stories for the complete component catalog.
- [x] Integrate the production React renderer into the playground through an application-owned component registry; keep action descriptors inert.
- [ ] Integrate the accessible Radix-backed primitives after browser-level interaction and accessibility coverage is available.

## Browser-level verification

Install the Chromium browser once, then run the end-to-end suite:

```bash
pnpm --filter @momken/sdui-playground exec playwright install chromium
pnpm --filter @momken/sdui-playground test:e2e
```

The Playwright suite runs against the Vite development server and covers the
Arabic RTL preview, invalid-document clearing, inert unknown components,
inert action descriptors, and desktop/mobile panel layout. CI installs
Chromium with system dependencies before running the same suite. These tests
verify browser behavior; they do not constitute a WCAG conformance audit.
