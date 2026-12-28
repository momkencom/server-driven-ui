# @momken/sdui-lov

Framework-agnostic contracts and pure helpers for server-driven List of Values (LOV) and reference fields.

## Capabilities

- Static and remote option sources using declarative, validated source identifiers (never arbitrary URLs or executable loaders).
- Arabic/English labels, descriptions, disabled options, and locale-aware static search.
- Single and multiple selection with required, minimum, maximum, duplicate, and option-membership validation.
- Cascading remote lists through declared field-to-parameter dependencies.
- Bounded, validated remote pages with cursor pagination.
- Injected cache adapters with tenant-, locale-, query-, cursor-, and dependency-scoped cache keys.
- Stale request completion guard for autocomplete and rapid dependency changes.

## Example

```ts
import {
  parseLovField,
  getLovDependencyValues,
  validateLovSelection,
} from "@momken/sdui-lov";

const branchField = parseLovField({
  lovVersion: "1.0",
  id: "branch",
  label: { en: "Branch", ar: "الفرع" },
  selection: "single",
  searchable: true,
  source: { kind: "remote", sourceId: "branches", pageSize: 20 },
});

const dependencies = getLovDependencyValues(
  { dependsOn: [{ field: "companyId", parameter: "company" }] },
  { companyId: "company-1" },
);

if (dependencies.ready) {
  // Pass the parameters to your trusted application API adapter.
}

const selection = validateLovSelection(
  { selection: "multiple", maxSelections: 3 },
  ["branch-1", "branch-2"],
);
```

## Remote loading and caching

The package does not perform network requests. The host supplies a loader and an optional cache adapter:

- Resolve `sourceId` through a server-owned API route registry; do not interpret it as a URL.
- Include the authenticated tenant scope in `tenantId` when building cache keys.
- Pass validated dependency parameters, locale, search query, and cursor to the host loader.
- Use `loadLovOptions` to validate responses and optionally cache them with a bounded TTL.
- Compare request IDs with `isCurrentLovRequest` before applying asynchronous results to UI state.

## Integration

Use the same field value contract from dynamic forms and grid filter editors: a string for single selection and a string array for multiple selection. The host renderer can map the field to its registered Select, Combobox, or MultiSelect component; no React runtime is required here.

## Security boundary

This package validates client contracts; it does not authorize access. The server must independently authenticate the caller, enforce tenant and row-level permissions, authorize each source ID, filter inaccessible records, and validate submitted option values. Cache keys must include the authenticated tenant scope. Do not expose tenant secrets or trust client-supplied dependency values for authorization.

The package does not fetch data, render UI, execute server code, or claim that client-side validation is a security boundary.
