# @momken/sdui-data-grid

Framework-agnostic schema and query engine for server-driven enterprise data grids.

## Capabilities

- Localized Arabic/English titles and column labels.
- Declarative text, number, date, boolean, and select columns.
- Server-side pagination contract with allow-listed page sizes.
- Multi-column sorting (up to three sort keys).
- Typed filters constrained by column type and declared filterability.
- Search query normalization with a bounded input length.
- A declared stable row-key field and row ID extraction with duplicate/missing ID rejection.
- Row selection helpers that preserve selections across pages.
- Declarative row and bulk action descriptors compatible with the core action contract.

## Example

```ts
import {
  createInitialGridQuery,
  normalizeGridQuery,
  parseDataGridSchema,
  validateGridResponse,
  getGridRowIds,
} from "@momken/sdui-data-grid";

const grid = parseDataGridSchema(serverGridDefinition);
const initialQuery = createInitialGridQuery(grid);
const query = normalizeGridQuery(grid, {
  ...initialQuery,
  search: "Mona",
  sort: [{ field: "name", direction: "asc" }],
  filters: [{ field: "active", operator: "eq", value: true }],
});

// Send query to the application API. Validate the returned page at the boundary.
const page = validateGridResponse(await api.listEmployees(query));
const rowIds = getGridRowIds(grid, page);
```

## Query contract

Pagination is one-based. Page size must be one of the values declared by the grid schema. Sorting accepts up to three unique fields, and every field must explicitly declare `sortable: true`. Filters accept only fields with `filterable: true`, and operators and values are checked against the column type. Text search is trimmed and limited to 200 characters.

Supported operators:

- Text: `eq`, `contains`, `startsWith`, `endsWith`, `isEmpty`, `isNotEmpty`.
- Number/date: `eq`, `gt`, `gte`, `lt`, `lte`, `isEmpty`, `isNotEmpty`.
- Boolean: `eq`, `isEmpty`, `isNotEmpty`.
- Select: `eq`, `in`, `isEmpty`, `isNotEmpty`.

## Security boundary

The schema is a client-side contract, not an authorization grant. The API must independently enforce tenant isolation, row-level access, allowed sort/filter fields, action permissions, and maximum page sizes. Never construct SQL identifiers directly from client input; map validated field keys to server-owned query expressions and parameterize values. The package does not fetch data, execute SQL, render React controls, or execute server-provided code.
