# @momken/sdui-mock-api

A zero-dependency local HTTP server for exercising the Momken Server-Driven UI API contract.

## Start

From the repository root:

```bash
pnpm --filter @momken/sdui-mock-api dev
```

The server listens on `http://127.0.0.1:3000` by default. Override `HOST` and `PORT` when needed:

```bash
HOST=127.0.0.1 PORT=3100 pnpm --filter @momken/sdui-mock-api dev
```

The Playground's HTTP source can then use `http://127.0.0.1:3000/v1`.

## Routes

| Method | Route | Behavior |
| --- | --- | --- |
| GET | `/health` | Health and protocol metadata |
| GET | `/v1/sdui/documents/:documentId` | Employee form, employee grid, or operations dashboard |
| POST | `/v1/sdui/actions/:actionId` | Validates route/body action IDs and returns a mock completed result |
| POST | `/v1/sdui/queries/lov/search` | Localized department search |
| POST | `/v1/sdui/queries/lov/hydrate` | Hydrates selected department values |
| POST | `/v1/sdui/queries/grid` | Employee grid with search, basic filters/sorting, and cursor pagination |

The API uses the same default route prefix and payload shapes as `@momken/sdui-api-client` and the optional NestJS adapter. Responses are deterministic demo data and are not persisted.

## CORS and safety

- The default allow-list covers the local Vite development and Playwright origins on ports 5173 and 4173.
- Configure a different allow-list by passing `allowedOrigins` to `createMockApiServer` in an embedding test or host.
- The server binds to loopback by default. It has no authentication, tenant isolation, durable storage, audit log, or production authorization; it is strictly a local development fixture.
- JSON request bodies are limited to 64 KiB. Only JSON object bodies are accepted on POST routes.
- Unknown document/source IDs and invalid route/body action ID pairs fail closed.

## Programmatic use

```js
import { createMockApiServer } from "@momken/sdui-mock-api";

const server = createMockApiServer({
  allowedOrigins: ["http://localhost:5173"],
});
server.listen(3000, "127.0.0.1");
```

## Tests

```bash
pnpm --filter @momken/sdui-mock-api test
```
