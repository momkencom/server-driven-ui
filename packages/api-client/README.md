# @momken/sdui-api-client

Framework-neutral HTTP client for the SDUI v1.0 API contract. It can connect the React runtime (or another client runtime) to NestJS, ASP.NET Core, Go, Java, Python, or any backend that implements the documented routes.

## Usage

```ts
import { createSduiApiClient } from "@momken/sdui-api-client";

const api = createSduiApiClient({
  baseUrl: "https://api.example.com/v1",
  headers: () => ({ authorization: `Bearer ${getAccessToken()}` }),
});

const document = await api.getDocument("employees");
await api.executeAction("employees.create", {
  requestId: crypto.randomUUID(),
  actionId: "employees.create",
  idempotencyKey: crypto.randomUUID(),
  input: { name: "Mona" },
});
```

## Features

- Validates every fetched document with `parseUiDocument` and checks the requested document ID.
- Supports actions, remote LOV search/hydration, and server-side grid queries.
- Uses the shared default `/sdui` route contract; configure `apiPrefix` for another mount path.
- Resolves headers per request for token rotation; supports credentials and `AbortSignal`.
- Injects the standard Fetch implementation for tests, SSR, and platform adapters.
- Provides typed `SduiApiError` values with HTTP status and bounded server error code/message.

The client does not authenticate users or authorize data. The backend remains responsible for tenant, row, field, and action policies. Use HTTPS and do not embed long-lived credentials in client bundles.
