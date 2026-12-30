# Server-Driven UI

A reusable, framework-agnostic protocol and runtime for secure, accessible, server-driven enterprise interfaces.

## Goals

- Keep the UI protocol independent from React and any server framework.
- Render only components registered by the client; never execute server-supplied JavaScript.
- Validate every document at runtime and authorize every data/action request on the server.
- Support enterprise forms, data grids, LOV, master-detail, dashboards, RTL/LTR, theming, and multi-brand configuration.

## Technology

- TypeScript with strict compiler settings.
- React as the first runtime adapter (not a Core dependency).
- Zod for runtime protocol validation.
- Framework-agnostic CSS design tokens; accessible Radix primitives through host-provided adapters.
- Vite for the local browser playground; Vitest for unit tests. The complete accessible primitive surface is documented in a framework-agnostic [component catalog](docs/catalog/component-catalog.md); a runnable Storybook workspace and browser-level accessibility verification remain planned.
- pnpm workspaces and Turborepo for the monorepo.

## Repository status

The repository contains the protocol foundation, React renderer, allow-listed action dispatcher, design tokens, theme engine, accessible primitives, dynamic forms, data-grid contracts, LOV/reference fields, actions/workflows, layouts/dashboards, and optional JSON, HTTP API, and NestJS adapters. JSON and HTTP document providers now implement one Core `DocumentSource` contract, and the React runtime can load either through the same renderer. P12 now includes a runnable local JSON playground with schema validation, sample documents, a trusted preview subset, and RTL/LTR controls. See [Architecture](docs/architecture/README.md), [Design Tokens](docs/design-system/design-tokens.md), [React Runtime](packages/react-runtime/README.md), [Primitives](packages/primitives/README.md), [Theme Engine](packages/theme/README.md), [Dynamic Forms](packages/forms/README.md), [Data Grid](packages/data-grid/README.md), [LOV & Reference Fields](packages/lov/README.md), [Actions & Workflows](packages/actions/README.md), [Layout Engine](packages/layout/README.md), [JSON Runtime](packages/json-runtime/README.md), [HTTP API Client](packages/api-client/README.md), [NestJS Adapter](packages/nestjs/README.md), [Runtime Adapter Architecture](docs/architecture/runtime-adapters.md), [Playground app](apps/playground/README.md), [Playground security brief](docs/playground/README.md), [Component catalog](docs/catalog/component-catalog.md), [Storybook integration status](docs/storybook/README.md), [Protocol examples](docs/examples/README.md), and [Roadmap](docs/ROADMAP.md).

## Development

Requirements: Node.js 22+ and pnpm 10+.

```bash
corepack enable
pnpm install
pnpm test
pnpm typecheck
pnpm build
```

Run the Playground and its standalone mock HTTP API in separate terminals:

```bash
pnpm --filter @momken/sdui-mock-api dev
pnpm --filter @momken/sdui-playground dev
```

The Playground can load bundled JSON or connect to the mock API at
`http://127.0.0.1:3000/v1`. The mock server is local development infrastructure
only; it does not implement production authentication, authorization, tenant
isolation, or persistence. See [Mock API](apps/mock-api/README.md).

## Security model

The server sends declarative, schema-validated UI documents. The client resolves component names through an explicit registry. Server payloads must not contain executable JavaScript, arbitrary imports, raw event handlers, or untrusted HTML. The server remains authoritative for tenant isolation, record access, field access, and action authorization.

## License

License selection is intentionally pending maintainer approval. No license grant is implied by this repository.
