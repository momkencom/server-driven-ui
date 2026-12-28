# Roadmap

## P0 — Repository foundation
- [x] Public repository, pnpm workspace, Turborepo, strict TypeScript, architecture/security docs, and verified GitHub Actions CI.

## P1 — Core protocol
- [x] Versioned protocol v1.0, Zod schemas, recursive nodes, declarative actions, and JSON-only payload validation.
- [ ] Add protocol compatibility fixtures and explicit unknown-field policy.

## P2 — React runtime registry and renderer
- [x] Immutable application-owned component registry, recursive React-compatible renderer, safe unknown-component fallback, and allow-listed action dispatcher with tests.

## P3 — Design tokens
- [x] Framework-agnostic semantic CSS tokens, light/dark scopes, density scales, RTL/LTR logical-property guidance.
- [ ] Add automated CSS validation and visual token previews.

## P4 — Theme engine
- [x] Theme resolution, tenant > brand > app precedence, density/direction attributes, and injected versioned persistence.

## P5 — Accessible primitives
- [x] React-adapter-based semantic controls and Radix component parts with token styling and contract tests.
- [ ] Add browser-level keyboard, screen-reader, contrast, and responsive verification before claiming WCAG conformance.

## P6 — Dynamic forms
- [x] Framework-agnostic form schema/validation, Arabic/English labels, conditional visibility, normalized values, and trusted host action submission.
- [x] CI verification: 53 workspace tests, typecheck, formatting, and builds.

## P7 — Data grids
- [x] Server-side pagination, sorting, filtering, row validation, stable row keys, and selection helpers.
- [x] CI verification: 69 workspace tests, typecheck, formatting, and builds.

## P8 — LOV and reference fields
- [x] Static/remote source contracts, localized options, cascading dependencies, bounded cursor pages, tenant-scoped cache contracts, and stale-request guards.
- [x] CI verification: 82 workspace tests, typecheck, formatting, and builds.

## P9 — Actions, workflows, and authorization
- [x] Typed action contracts, idempotency policies, workflow DAGs, approval gates, and fail-closed authorization affordances.
- [x] CI verification: 93 workspace tests, typecheck, formatting, and builds.

## P10 — Layouts, dashboards, and master-detail
- [x] Validated regions, stacks, grids, tabs, widgets, master-detail contracts, and scoped preferences.
- [x] CI verification: 106 workspace tests, typecheck, formatting, and builds.

## P11 — NestJS adapter
- [x] Optional NestJS controller/module factories, validated document/action endpoints, host-owned context and authorization, idempotency validation, and audit hooks.
- [x] CI run 52410064294: 118 tests, typecheck, formatting, and all package builds.
- [ ] Add a real NestJS application integration test against supported NestJS versions.

## P12 — Storybook, playground, and documentation
- [x] Define the playground workflow, security requirements, and acceptance criteria.
- [x] Add protocol v1.0 JSON examples for an Arabic RTL employee form, English LTR data grid, and Arabic RTL dashboard.
- [ ] Add a runnable browser-based JSON editor with live schema validation.
- [ ] Add safe preview backed by a trusted application component registry.
- [ ] Add Arabic RTL and English LTR preview controls.
- [ ] Add browser tests for editing, invalid JSON, schema errors, and preview isolation.
- [ ] Add Storybook with component catalog stories and accessibility interaction examples.
- [ ] Verify frozen-lockfile install, formatting, typecheck, tests, and builds after the app additions.

## P13 — Security, accessibility, and performance hardening

## P14 — Edu-ERP integration

## P15 — Versioning and stable release

A phase is complete only when its acceptance criteria, tests, documentation, and CI checks are verified. Partial or blocked items must not be represented as complete.
