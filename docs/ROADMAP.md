# Roadmap

## P0 — Repository foundation

- [x] Create public GitHub repository.
- [x] Establish pnpm workspace and Turborepo conventions.
- [x] Establish strict TypeScript baseline and contribution rules.
- [x] Document architecture and security invariants.
- [x] Verify GitHub Actions CI: frozen-lockfile install, formatting, typecheck, tests, and build.

## P1 — Core protocol

- [x] Define the versioned UI document contract (protocol v1.0).
- [x] Add Zod schemas and inferred TypeScript types.
- [x] Validate recursive nodes and declarative action descriptors.
- [x] Restrict props and action payloads to JSON-compatible values.
- [x] Add tests for valid documents, defaults, unsupported versions, and executable values.
- [ ] Add protocol compatibility fixtures and explicit unknown-field policy.

## P2 — React runtime registry and renderer

- [x] Add an immutable application-owned component registry with safe identifier validation.
- [x] Test explicit registration, inherited-property exclusion, reserved identifiers, and immutable metadata.
- [x] Add the React-compatible runtime package and recursive renderer.
- [x] Add safe unknown-component fallback that preserves nested children.
- [x] Define allow-listed action dispatch contracts with target/type validation and app-owned handlers.
- [x] Add renderer and dispatcher tests for recursive rendering, unknown components, reserved props, document context, allow-listed targets, and action types.

## P3 — Design token package

- [x] Add framework-agnostic @momken/sdui-tokens package.
- [x] Define semantic color, typography, spacing, radius, shadow, motion, and z-index tokens.
- [x] Add light/dark token scopes and compact/comfortable/spacious density tokens.
- [x] Document RTL/LTR logical-property and multi-brand override contracts.
- [ ] Add automated CSS validation and visual token previews.

## P4 — Theme engine

- [x] Resolve light/dark/system preferences with deterministic SSR fallback.
- [x] Add scoped multi-brand and tenant theme configuration with tenant > brand > app precedence.
- [x] Add runtime density and direction configuration through fixed root attributes.
- [x] Define versioned safe persistence and SSR hydration behavior through injected adapters.

## P5 — Accessible primitives and component catalog

- [x] Add @momken/sdui-primitives with an application-provided React adapter and Radix primitive bindings.
- [x] Add semantic Button and TextField controls with safe defaults and token-based variants.
- [x] Add Radix Label, Checkbox, Switch, Dialog, Select, DropdownMenu, and Tabs component parts.
- [x] Add semantic token styling with CSS logical properties, focus-visible states, and RTL inheritance.
- [x] Add contract tests for semantic controls, controlled state, Radix binding completeness, composition, full composite-part mapping, nested children, and ARIA/data attribute passthrough.
- [ ] Add browser-level keyboard, screen-reader, contrast, and responsive verification before claiming WCAG conformance.

## P6 — Dynamic forms and validation

- [x] Add framework-agnostic @momken/sdui-forms package with versioned Zod form schema.
- [x] Support localized Arabic/English labels and descriptions.
- [x] Support Text, Number, Date, Select, and Checkbox field contracts.
- [x] Add declarative conditional visibility with allow-listed comparison operators.
- [x] Add locale-aware validation, normalized values, defaults, and hidden-field exclusion.
- [x] Route valid submissions through the host application's trusted action dispatcher.
- [x] Add schema and engine tests plus package integration documentation.
- [x] Verify frozen-lockfile install, Prettier, typecheck, tests (53 total), and build in CI run 52393463170.

## P7 — Server-side data grids and pagination

- [x] Add framework-agnostic @momken/sdui-data-grid schema and engine.
- [x] Define localized columns and safe field identifiers with strict Zod validation.
- [x] Define one-based server-side pagination and allow-listed page sizes.
- [x] Add multi-column sorting with sortable-column enforcement.
- [x] Add type-aware filtering with filterable-column and operator enforcement.
- [x] Validate paged row responses and calculate page counts.
- [x] Add page-independent row selection and visible-row bulk selection helpers.
- [x] Verify frozen-lockfile install, Prettier, typecheck, tests (69 total), and build in CI run 52394807822.

## P8 — LOV and reference fields

- [x] Add framework-agnostic @momken/sdui-lov schema and engine package.
- [x] Define static and remote source contracts with safe source identifiers (no arbitrary URLs or executable loaders).
- [x] Add localized options, single/multiple selection, and selection cardinality validation.
- [x] Add locale-aware static search and declarative cascading dependencies.
- [x] Add bounded cursor-page validation, tenant-scoped cache keys, injected cache adapters, and stale-request guards.
- [x] Document form/grid value interoperability and server-owned authorization boundaries.
- [x] Verify frozen-lockfile install, Prettier, typecheck, tests (82 total, including 13 LOV tests), and build in CI run 52398062748.

## P9 — Actions, workflows, and authorization contracts

- [x] Add framework-agnostic @momken/sdui-actions contracts and pure helpers.
- [x] Define typed action inputs, permission identifiers, audit and idempotency policies.
- [x] Validate action requests against action definitions and enforce declared idempotency-key policy.
- [x] Define action result states and stable failure codes.
- [x] Define declarative workflow DAGs with unique steps, dependency validation, and approval permission gates.
- [x] Add workflow readiness helper without treating client state as persisted workflow truth.
- [x] Add short-lived authorization snapshot schema and fail-closed UI affordance helper.
- [x] Document server-owned authentication, authorization, tenant/record checks, audit, and idempotency enforcement.
- [x] Verify frozen-lockfile install, Prettier, typecheck, tests (93 total, including 11 Actions tests), and build in CI run 52400768576.

## P10 — Layouts, dashboards, and master-detail

- [x] Add framework-agnostic @momken/sdui-layout schemas and pure layout helpers.
- [x] Define nested region, stack, responsive grid, tab, widget, and master-detail contracts.
- [x] Validate stable node/widget IDs, active tabs, grid spans, breakpoint order, and widget registry references.
- [x] Add safe widget reordering with complete-permutation validation.
- [x] Add versioned tenant/user/layout-scoped preferences with injected persistence adapters.
- [x] Document RTL/LTR logical layout integration, host theme integration, and server-owned authorization boundaries.
- [x] Verify frozen-lockfile install, Prettier, typecheck, tests (106 total, including 13 Layout tests), and package builds in GitHub Actions.

## P11 — Optional NestJS adapter

- [x] Add optional @momken/sdui-nestjs workspace package without introducing a NestJS runtime dependency into Core.
- [x] Add a NestJS controller factory and ready-to-import module factory with host-provided decorators and guards.
- [x] Add validated UI document and action endpoints using the shared Core and Actions contracts.
- [x] Require host-owned document and action authorization callbacks; fail closed at the service API boundary.
- [x] Add action input validation, idempotency contract validation, trusted handler registration, and successful-action audit hooks.
- [x] Add unit tests for document validation, authorization ordering, action execution, and NestJS route/module registration.
- [x] Verify frozen-lockfile install, format check, typecheck, all tests (118 total; 12 NestJS adapter tests), and package builds in CI run 52410064294.
- [x] Add a real NestJS 11 HTTP integration test using @nestjs/testing and Supertest for route registration, guard execution, validated documents, actions, and error mapping.
- [ ] Run the integration suite against NestJS 10 in a separate compatibility matrix before claiming cross-major integration coverage.

## P12 — Storybook, playground, and documentation

- [x] Define the playground workflow, security requirements, and acceptance criteria.
- [x] Add protocol v1.0 JSON examples for an Arabic RTL employee form, English LTR data grid, and Arabic RTL dashboard.
- [x] Add a runnable Vite browser app with a local JSON editor, sample selector, copy/reset controls, and immediate schema validation.
- [x] Add a trusted preview allow-list for the documented component subset; unknown components render as inert labels.
- [x] Add automatic, RTL, and LTR preview direction controls.
- [x] Keep action descriptors inert, disable preview controls, render untrusted values as text, and enforce 256 KiB / 32-level / 500-node playground limits.
- [x] Extract the preview text sink and add regression tests for markup-looking strings and non-primitive values (3 security-focused tests).
- [x] Derive Playground validation, direction, and locale state in a pure module with an explicit top-level discriminant; cover invalid-source clearing, RTL/LTR override precedence, and preview language metadata with unit tests.
- [x] Add validation tests for maintained fixtures, malformed JSON, unsupported protocol versions, and byte/depth/node limits, including exact UTF-8 byte, nesting-depth, and node-count boundaries (11 validation tests).
- [x] Verify frozen-lockfile install, Prettier, typecheck, all tests, and builds in GitHub Actions CI run 52413508205.
- [x] Publish a framework-agnostic accessible primitive catalog covering all exported controls and composite parts.
- [x] Add a protocol fixture composing native controls, Dialog, Select, DropdownMenu, and Tabs; validate it in the playground test suite.
- [x] Document the Storybook workspace boundary, dependency/lockfile requirements, and story acceptance matrix.
- [x] Add a runnable Storybook catalog using the trusted React preview registry, with Arabic RTL and English LTR fixtures, light/dark token controls, and disabled-action interaction assertions.
- [x] Add real React/Radix host-adapter stories for Label, Checkbox, Switch, Dialog, Select, DropdownMenu, and Tabs; use actual Radix package exports, not mocks.
- [x] Add a live `/radix.html` host-adapter showcase with Arabic RTL content and token-based responsive styling.
- [x] Add Storybook play assertions for controlled form state, dialog focus/escape behavior, menu keyboard operation, and tab navigation.
- [x] Add Playwright Chromium coverage for real Radix controls, dialog Escape, Select selection, menu and Tabs keyboard navigation, RTL, and mobile layout.
- [x] Integrate the accessible Radix-backed primitives into the Playground using the application's installed React and Radix versions.
- [x] Integrate the production React renderer into the playground through an application-owned component registry; keep server action descriptors inert.

## P13 — Security, accessibility, and performance hardening

- [x] Add reduced-motion and forced-colors CSS fallbacks to the accessible primitive stylesheet; document browser-verification requirements.
- [x] Verify keyboard operation, controlled state, dialog Escape handling, RTL inheritance, and mobile layout for real Radix components in Chromium.
- [ ] Complete manual screen-reader, contrast, and reduced-motion checks across supported browser/OS combinations before making any WCAG conformance claim.

## P14 — Edu-ERP integration

- [x] Audit the existing Edu-ERP `@momken/ui-platform`, metadata, NestJS API, and React 19 boundaries before designing integration.
- [x] Preserve Edu-ERP ownership of school/business models, tenant configuration, RBAC, field ACL, record rules, and published document lifecycle.
- [x] Extend the reusable forms engine with declarative `requiredWhen` conditions and tests for conditional text and checkbox requirements.
- [x] Document the compatibility map for existing `UiDocumentSchema`, `IrModelDef`, data tables, LOV fields, Detail Tabs, actions, and tenant authorization.
- [x] Implement and test a typed Edu-ERP-to-SDUI protocol adapter against the existing Edu-ERP source contracts without duplicating metadata or business rules.
- [x] Add tenant-scoped remote LOV search/hydration and cursor-based server-side grid provider contracts with strict request/response validation and tests.
- [ ] Add a real Edu-ERP API/database integration fixture for `detail_tabs`, remote LOV, and server-side data-grid pagination.
- [ ] Validate the adapter against Edu-ERP NestJS authorization and tenant-scope integration tests.

## P14.1 — Request-scoped NestJS query endpoints

- [x] Add optional NestJS routes for remote LOV search, selected-value hydration, and server-side grid queries.
- [x] Require both a request-scoped query-service factory and host authorization callback; endpoints fail closed when either is absent.
- [x] Derive query service scope from the authenticated request context per request rather than capturing a process-wide tenant.
- [x] Authorize the logical source identifier before invoking the query provider; reject malformed bodies and URL-like source identifiers.
- [x] Add service and controller registration tests for request scoping, authorization ordering, and all query routes.
- [ ] Verify the NestJS query routes against Edu-ERP's real NestJS guards, metadata ACL, row rules, and provider implementation.

## P14.2 — Framework-neutral JSON and HTTP adapters

- [x] Add `@momken/sdui-json` for parsing, validating, and registering static protocol v1.0 JSON documents.
- [x] Add `@momken/sdui-api-client` for framework-neutral document, action, LOV, and grid HTTP requests.
- [x] Validate fetched documents and action route/body identity; support dynamic headers, credentials, request cancellation, and structured HTTP errors.
- [x] Document a shared HTTP contract that can be implemented by NestJS, ASP.NET Core, Go, Java, Python, or another backend.
- [x] Keep JSON documents declarative and preserve application-owned component/action registries.
- [ ] Verify the new packages through the full frozen-lockfile CI pipeline and add an API contract integration fixture against a non-NestJS backend.

## P15 — Versioning and stable release

A phase is complete only when its acceptance criteria, tests, documentation, and CI checks are verified. Items marked as partial or blocked must not be represented as complete.

## P14.3 — Unified runtime document sources

- [x] Define a Core `DocumentSource` contract with optional request cancellation.
- [x] Adapt validated JSON registries and the HTTP API client to the same source contract.
- [x] Add a React document loader that feeds either source into the existing synchronous renderer.
- [x] Add adapter and loader tests for successful resolution, missing documents, cancellation forwarding, and load failures.
- [x] Document trusted application-level source selection and preserve the component registry security boundary.
- [ ] Verify frozen-lockfile install, formatting, typecheck, full tests, browser E2E, package builds, and Storybook in CI.

## P14.4 — Local HTTP mock API

- [x] Add a zero-dependency Node.js mock server implementing the shared SDUI document, action, LOV, and grid routes.
- [x] Reuse the maintained protocol JSON fixtures and provide deterministic demo query/action data.
- [x] Add bounded JSON request parsing, stable error responses, loopback binding, and an explicit local CORS allow-list.
- [x] Add Node.js HTTP contract tests for health, documents, actions, LOV, grid pagination, malformed/oversized payloads, and CORS.
- [x] Start the mock API alongside Vite in Playwright and verify a real browser request against the running server.
- [x] Verify the final frozen-lockfile CI pipeline and document the mock server's non-production security boundary.
