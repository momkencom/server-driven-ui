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
- Framework-agnostic CSS design tokens; Tailwind CSS 4 and accessible Radix primitives for React components.
- Vitest for unit tests; Storybook and Playwright are planned for component documentation and browser-level verification.
- pnpm workspaces and Turborepo for the monorepo.

## Repository status

The repository contains the protocol foundation, React renderer, allow-listed action dispatcher, design tokens, theme engine, accessible Radix-backed component catalog, framework-agnostic dynamic forms engine, server-driven data grid schema/query engine, and reusable LOV/reference-field contracts, declarative action/workflow/authorization contracts, reusable layout/dashboard contracts, and the optional NestJS server adapter with host-owned authorization and audit hooks. See [Architecture](docs/architecture/README.md), [Design Tokens](docs/design-system/design-tokens.md), [React Runtime](packages/react-runtime/README.md), [Primitives](packages/primitives/README.md), [Theme Engine](packages/theme/README.md), [Dynamic Forms](packages/forms/README.md), [Data Grid](packages/data-grid/README.md), [LOV & Reference Fields](packages/lov/README.md), [Actions & Workflows](packages/actions/README.md), [Layout Engine](packages/layout/README.md), [NestJS Adapter](packages/nestjs/README.md), and [Roadmap](docs/ROADMAP.md).

## Development

Requirements: Node.js 22+ and pnpm 10+.

```bash
corepack enable
pnpm install
pnpm test
pnpm typecheck
pnpm build
```

## Security model

The server sends declarative, schema-validated UI documents. The client resolves component names through an explicit registry. Server payloads must not contain executable JavaScript, arbitrary imports, raw event handlers, or untrusted HTML. The server remains authoritative for tenant isolation, record access, field access, and action authorization.

## License

License selection is intentionally pending maintainer approval. No license grant is implied by this repository.
