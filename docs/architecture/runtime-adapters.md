# Runtime adapters

The SDUI protocol is independent of the backend framework. Choose the adapter that matches how an application supplies documents and data.

| Adapter        | Package                   | Use case                                                                                            |
| -------------- | ------------------------- | --------------------------------------------------------------------------------------------------- |
| JSON documents | `@momken/sdui-json`       | Bundle or load static JSON documents without a backend service.                                     |
| HTTP API       | `@momken/sdui-api-client` | Connect to any REST backend that implements the SDUI HTTP contract.                                 |
| NestJS server  | `@momken/sdui-nestjs`     | Add the optional server-side controller and host-owned authorization hooks to a NestJS application. |

## JSON-only application

```ts
import { createJsonDocumentRegistry } from "@momken/sdui-json";

const documents = createJsonDocumentRegistry([
  { id: "employees", document: employeeDocumentJson },
]);
const document = documents.get("employees");
```

The registry validates every document using the shared Core protocol schema. JSON is declarative data only: it cannot register React components, provide executable handlers, or bypass the application's component registry. Static JSON documents do not provide remote data queries or server-side mutations; connect an API adapter for those capabilities.

## Any HTTP backend

```ts
import { createSduiApiClient } from "@momken/sdui-api-client";

const api = createSduiApiClient({
  baseUrl: "https://api.example.com/v1",
  headers: () => ({ authorization: `Bearer ${getAccessToken()}` }),
  credentials: "include",
});

const document = await api.getDocument("employees");
const result = await api.executeAction("employees.create", {
  requestId: crypto.randomUUID(),
  actionId: "employees.create",
  idempotencyKey: crypto.randomUUID(),
  input: { name: "Mona" },
});
const options = await api.searchLov({
  sourceId: "departments",
  query: "science",
  locale: "en",
});
```

The client uses the same HTTP routes as the optional NestJS adapter by default. Other backends (ASP.NET Core, Go, Java, Python, or custom services) can implement the same contract. Set `apiPrefix` when the server mounts the routes elsewhere. Supply rotating credentials through the `headers` callback; pass an `AbortSignal` per call to cancel requests.

## HTTP contract

| Method | Default route                 | Contract                                                         |
| ------ | ----------------------------- | ---------------------------------------------------------------- |
| GET    | `/sdui/documents/:documentId` | Return one protocol v1.0 UI document.                            |
| POST   | `/sdui/actions/:actionId`     | Accept an `ActionRequest`; route and body action IDs must match. |
| POST   | `/sdui/queries/lov/search`    | Accept a remote LOV search request.                              |
| POST   | `/sdui/queries/lov/hydrate`   | Hydrate selected LOV values.                                     |
| POST   | `/sdui/queries/grid`          | Accept a server-side grid query.                                 |

Successful responses use JSON. Return standard HTTP status codes and, when possible, an error object with `message` and optional `code`. The API client validates UI documents and reports non-2xx responses as `SduiApiError`.

## Security boundaries

- The API client never treats client-side permissions as authorization. Every backend must authenticate and authorize each document, query, and action request.
- Derive actor and tenant scope from trusted server-side identity, not request body fields.
- Register components and action handlers in application code. Server JSON contains no executable JavaScript, imports, event handlers, or raw HTML.
- Use HTTPS in production. Never hard-code access tokens; provide short-lived credentials through the header callback.
- The JSON registry is suitable for trusted, bundled or deployment-managed static documents. Do not accept arbitrary user-uploaded JSON as trusted application configuration without validation and governance.


## One source contract for every runtime

The Core package exports `DocumentSource`, an asynchronous document lookup contract. The JSON package adapts an immutable local registry with `createJsonDocumentSource`; the HTTP package adapts `SduiApiClient` with `createApiDocumentSource`. Both return the same validated `UiDocument` type and accept an optional `AbortSignal`.

The React runtime exports `createReactDocumentLoader(source, render)`. It loads a document and passes it to the existing synchronous renderer. Consequently, the rendering path and trusted component registry remain unchanged when an application switches between local JSON and HTTP. Select the source in trusted application configuration; never allow a server document to choose arbitrary network origins or executable loaders.
