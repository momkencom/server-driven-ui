# @momken/sdui-edu-erp-adapter

A pure conversion boundary from an already-authorized, published Edu-ERP
`UiDocumentSchema` value to the reusable SDUI protocol v1.0.

## Ownership and trust boundary

- Edu-ERP remains the source of truth for document lifecycle, tenant identity,
  model metadata, field ACL, RBAC, data queries, and action authorization.
- This package performs no database access, network requests, permission checks,
  expression evaluation, or action execution.
- Only published documents are accepted. The caller must load the published
  version after authenticating and authorizing the request.
- The caller supplies locale, direction, and a logical data-source ID.
  The document's `dataSource.endpoint` is deliberately discarded.
- Edu-ERP condition strings require a host-provided safe translator. Missing
  or unsupported translations fail closed.
- Action codes are emitted as inert descriptors. The host must resolve them
  through its own trusted dispatcher and re-check permissions on every request.

## Current coverage

Supports metric strips, form sections, data tables, and detail tabs. Kanban
conversion is explicitly rejected until a stable SDUI component contract exists.
The adapter preserves document version and tenant scope as metadata; these
values are not authorization claims.

This package does not yet provide the host data-source resolver, remote LOV
provider bridge, or server-side data-grid API wiring. Those remain follow-up
integration slices.
