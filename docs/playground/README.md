# Interactive Playground — P12 implementation brief

The playground is the safe authoring and inspection surface for protocol v1.0 documents. It is a development tool, not a production authorization boundary.

## User workflow

1. Select a maintained example or paste a JSON UI document.
2. Edit the document as JSON; do not author JavaScript, JSX, expressions, imports, or event callbacks.
3. Parse and validate with parseUiDocument from @momken/sdui-core.
4. Inspect validation errors with a path to the invalid field.
5. Preview only through an explicitly configured application-owned component registry and renderer adapter.
6. Switch between Arabic RTL and English LTR examples.
7. Copy or export the validated JSON document.

## Security requirements

- Never use eval, Function, dynamic imports derived from a document, HTML injection, or server-supplied component implementations.
- Never create a component registry from document contents. The registry must be configured by trusted host code.
- Never execute actions by default. Action descriptors remain data; execution requires an explicit mock handler supplied by the host.
- Do not send documents to a remote service automatically. Local editing and validation must work without network access.
- Bound document size and nesting depth before previewing; parser failures must not crash the editor.
- Preview visibility, disabled state, and client validation are not authorization controls.

## Planned workspace shape

- apps/storybook: component catalog, usage guidance, RTL/LTR stories, keyboard interaction examples.
- apps/playground: JSON editor, validation panel, safe preview, sample selector, locale/direction controls.
- examples/documents: protocol fixtures shared by documentation, playground, and automated tests.

## Acceptance criteria

- [x] Define the playground workflow and security boundary.
- [x] Add reusable protocol v1.0 JSON examples for forms, data grids, and dashboards.
- [ ] Add a runnable browser-based editor with live schema validation.
- [ ] Add safe preview backed by a trusted application component registry.
- [ ] Add Arabic RTL and English LTR preview controls.
- [ ] Add browser tests for editing, invalid JSON, schema errors, and preview isolation.
- [ ] Add Storybook with documented stories for the component catalog.
- [ ] Verify frozen-lockfile install, format, typecheck, tests, and builds.

P12 is in progress. This document and the fixtures do not claim that Storybook or the browser playground is already runnable.
