# Roadmap

## P0 — Repository foundation

- [x] Create private GitHub repository.
- [x] Establish pnpm workspace and Turborepo conventions.
- [x] Establish strict TypeScript baseline and contribution rules.
- [x] Document architecture and security invariants.
- [ ] Verify GitHub Actions CI: current jobs fail before runner assignment (runner ID 0; no steps/logs available).

## P1 — Core protocol

- [x] Define the versioned UI document contract (protocol v1.0).
- [x] Add Zod schemas and inferred TypeScript types.
- [x] Validate recursive nodes and declarative action descriptors.
- [x] Restrict props and action payloads to JSON-compatible values.
- [x] Add tests for valid documents, defaults, unsupported versions, and executable values.
- [ ] Add protocol compatibility fixtures and explicit unknown-field policy.

## P2 — React runtime registry and renderer

- [ ] Explicit allow-listed component registry.
- [ ] Safe renderer with unknown-component fallback.
- [ ] Runtime state and action dispatch contracts.
- [ ] Renderer tests for malformed and unknown component references.

## P3 — Design token package

- [x] Add framework-agnostic `@momken/sdui-tokens` package.
- [x] Define semantic color, typography, spacing, radius, shadow, motion, and z-index tokens.
- [x] Add light/dark token scopes and compact/comfortable/spacious density tokens.
- [x] Document RTL/LTR logical-property and multi-brand override contracts.
- [ ] Add automated CSS validation and visual token previews.

## P4 — Theme engine

- [ ] Resolve light/dark/system preferences.
- [ ] Add scoped multi-brand and tenant theme configuration.
- [ ] Add runtime density and direction configuration.
- [ ] Define safe persistence and SSR hydration behavior.

## P5 — Accessible primitives and component catalog

## P6 — Dynamic forms and validation

## P7 — Server-side data grids and pagination

## P8 — LOV and reference fields

## P9 — Actions, workflows, and authorization contracts

## P10 — Layouts, dashboards, and master-detail

## P11 — NestJS adapter

## P12 — Storybook, playground, and documentation

## P13 — Security, accessibility, and performance hardening

## P14 — Edu-ERP integration

## P15 — Versioning and stable release

A phase is complete only when its acceptance criteria, tests, documentation, and CI checks are verified. Items marked as partial or blocked must not be represented as complete.
