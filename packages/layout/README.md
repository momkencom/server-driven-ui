# Layout Engine

`@momken/sdui-layout` provides framework-agnostic, declarative layout contracts and pure helpers for enterprise server-driven interfaces.

## Capabilities

- Versioned layout documents with nested regions, stacks, responsive grids, tabs, widgets, and master-detail compositions.
- Stable, validated identifiers and strict object schemas; arbitrary CSS, HTML, JavaScript, and event handlers are not part of the protocol.
- Breakpoint definitions with ordered minimum widths and bounded column counts.
- Dashboard widget declarations and validation that every widget node resolves to a declared widget.
- Safe widget ordering through complete-permutation validation.
- Versioned user layout preferences with tenant, user, and layout identity checks.
- Injected asynchronous preference adapters; no browser globals, network access, or storage implementation is assumed.

## Example

```ts
import { parseDashboardDefinition } from "@momken/sdui-layout";

const dashboard = parseDashboardDefinition({
  dashboardVersion: "1.0",
  id: "asset-dashboard",
  breakpoints: [
    { name: "mobile", minWidth: 0, columns: 1 },
    { name: "desktop", minWidth: 1024, columns: 12 },
  ],
  widgets: [
    {
      id: "asset-count",
      type: "metric",
      title: { en: "Asset count", ar: "عدد الأصول" },
    },
  ],
  layout: {
    type: "grid",
    id: "dashboard-grid",
    columns: 12,
    children: [
      {
        node: {
          type: "widget",
          id: "asset-count-node",
          widgetId: "asset-count",
        },
        colSpan: 4,
      },
    ],
  },
});
```

## Security and integration boundaries

Layout and preference validation is not authorization. A stored preference is untrusted input and must not grant access to widgets, records, fields, or actions. The server must authorize every data request and action, enforce tenant isolation, and decide which widget definitions and data are available. The client should map widget types through an application-owned registry and render only trusted components.

The layout direction uses logical concepts and the document's `direction` setting; renderers should use CSS logical properties rather than hard-coded left/right positioning. Theme and density are supplied by the host theme engine.

## Development

Run package checks from the repository root:

```bash
pnpm --filter @momken/sdui-layout test
pnpm --filter @momken/sdui-layout typecheck
pnpm --filter @momken/sdui-layout build
```
