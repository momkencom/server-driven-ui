# Edu-ERP integration contract

## Decision

Integrate the reusable Server-Driven UI framework with the existing Edu-ERP
dynamic UI platform. Do not create a second metadata registry, document
registry, page builder, authorization system, or school/business rules engine.

The integration is an adapter boundary, not a rewrite. Edu-ERP remains the
system of record for its current document schema, model metadata, tenant
configuration, permissions, and domain behavior.

## Existing Edu-ERP ownership

The integration was designed against the public `momkencom/Edu-erp`
repository and its current source layout:

- `packages/ui-platform`: `UiDocumentSchema`, Zod validation,
  `UiDocumentRegistry`, and React renderers.
- `packages/metadata`: `IrModelDef`, `IrFieldDef`, safe expressions,
  domain AST validation, and Prisma query compilation.
- `apps/api`: NestJS endpoints, authentication guards, permissions,
  tenant scoping, and Prisma-backed services.
- `packages/database`: PostgreSQL persistence and immutable
  metadata/document records.
- `apps/web`: React 19 application and the existing Manara design system.

These remain authoritative. The adapter consumes validated document and
metadata values supplied by Edu-ERP; it must not maintain copies of their
schemas or registries.

## Reusable framework mapping

- **Document envelope and registry:** Map `UiDocumentSchema` and
  `UiDocumentRegistry` to `@momken/sdui-core` protocol v1.0 at the API
  boundary. Preserve Edu-ERP version/status lifecycle and tenant identity.
- **Model metadata:** Map `IrModelDef` / `IrFieldDef` into trusted host
  adapters for core, forms, data-grid, and LOV. Do not move model definitions
  into SDUI.
- **Form sections:** Map `form_section` / `UiFieldBinding` to
  `@momken/sdui-forms`. The server still validates submitted values against
  the authoritative model.
- **Conditional requirements:** Map `requiredWhen` to the forms
  `requiredWhen` condition. Apply it only when its safe condition matches;
  client validation is never authorization.
- **Tables:** Map `data_table` to `@momken/sdui-data-grid` and use server
  pagination, sorting, and filtering. Do not load a capped result set and
  paginate it locally.
- **LOV / reference fields:** Map to `@momken/sdui-lov`. Resolve source
  identifiers through server-owned providers and support search, cursor
  pagination, selected-value hydration, cascades, and tenant-scoped cache keys.
- **Detail Tabs:** Map `detail_tabs` to `@momken/sdui-layout` Tabs and the
  trusted React registry. Render declared tab IDs and field bindings; reject
  unknown tab references.
- **Actions:** Map `UiActionBinding` to `@momken/sdui-actions`. Translate
  action codes to server-registered definitions. Keep permission checks,
  idempotency, transactions, and audit server-owned.
- **NestJS security:** Use `@momken/sdui-nestjs` with Edu-ERP request context
  and authorization callbacks. Do not bypass existing tenant/RBAC guards.
- **Design system:** Bind `@momken/sdui-primitives` to the app's installed
  React 19 and Radix/Manara components. Do not introduce a second visual
  design system.

## NestJS query endpoint bridge

The reusable NestJS adapter now exposes optional POST endpoints for remote LOV search, selected-value hydration, and server-side grid queries. Enable them only by supplying both a request-scoped query-service factory and a host authorization callback. The factory receives the authenticated request context and must derive tenant and actor scope from trusted server state. The authorization callback must apply the existing Edu-ERP model, field, row, branch, and tenant rules before the provider executes.

This is an integration seam, not a completed Edu-ERP connection: no Edu-ERP database provider is registered in this repository, and no production endpoint is enabled by default. The host must map each logical source ID to an application-owned provider and must never interpret client fields as SQL identifiers or raw query fragments.

## Known compatibility gaps to close

1. **Detail Tabs:** Edu-ERP schema accepts `detail_tabs`, but the current
   `UiDocumentRenderer` does not render that node type. Map it to the
   framework's declarative Tabs layout and add a real rendered fixture.
2. **LOV:** Edu-ERP has LOV field components and tests, but the platform
   integration needs a consistent remote search, pagination, selection
   hydration, and cascading-source contract. Use `@momken/sdui-lov` as the
   reusable engine; keep source resolution in Edu-ERP.
3. **Tables:** Replace local-only pagination/filtering over bounded API
   responses with the framework's server-side grid query contract. Preserve
   existing tenant and row-level scoping in API handlers.
4. **Conditional required fields:** Edu-ERP validates `requiredWhen`
   expressions but its current form renderer does not apply them. The reusable
   forms engine now supports safe `requiredWhen` conditions. The Edu-ERP
   bridge must explicitly map its supported expression subset or reject
   unsupported expressions.
5. **Actions and security:** UI action visibility is only a display hint.
   Every action endpoint must continue to authenticate and authorize the
   current principal, tenant, branch, record, field, and permission.

## Adapter boundary

The planned adapter should expose four narrow host-provided ports:

- **Document source:** Load only the published document version for the
  authenticated tenant and requested module/model/view.
- **Metadata source:** Resolve the existing `IrModelDef` and field
  definitions for that request.
- **Data source resolver:** Map a declared logical data-source ID to an
  application-owned query provider. Never fetch an arbitrary URL supplied by
  a UI document.
- **Action dispatcher:** Resolve action codes to registered server handlers
  and invoke the existing Edu-ERP authorization, idempotency, transaction,
  and audit services.

The conversion is implemented as the pure `@momken/sdui-edu-erp-adapter`
package. It accepts an already-authorized published document, host-selected
locale/direction, a logical data-source ID, and an optional safe-condition
translator. It must not query Prisma, infer tenant identity from client
payloads, or implement school/business rules.

## Rollout sequence

1. [x] Add the typed conversion contract and fixture tests in the reusable
       framework repository.
2. Integrate the converter behind an optional Edu-ERP API adapter while
   keeping current routes available.
3. Ship Detail Tabs and remote LOV as independently testable vertical slices.
4. Connect the query-service ports to Edu-ERP's authorized metadata and
   provider services; preserve tenant and row-level scope in every provider.
5. Move data tables to cursor-based server query execution with explicit
   pagination/sort/filter allowlists.
6. Enable conditional required fields and compare behavior against the
   current Edu-ERP expression engine.
7. Validate tenant/RBAC/field ACL parity with Edu-ERP integration tests before
   switching any production route.

## Acceptance criteria

- No duplicate model metadata or document registry is introduced.
- The adapter accepts published documents only and discards arbitrary source
  endpoints.
- Unsupported expression translations fail closed; action descriptors remain
  inert.
- Arabic/English labels and RTL/LTR direction are preserved.
- Published document versions remain immutable and tenant-scoped.
- No raw HTML, JavaScript, event handlers, or arbitrary network URLs enter the
  protocol.
- All actions and data reads are authorized by the Edu-ERP server on every
  request.
- Detail Tabs, LOV, and data-grid behavior have real browser/API integration
  coverage.
