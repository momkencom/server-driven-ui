# @momken/sdui-react

A React-compatible renderer for the Momken Server-Driven UI protocol. React itself remains application-owned: pass a React element factory and a trusted component registry to `createReactRenderer`.

## Document sources

The renderer stays synchronous and accepts validated `UiDocument` values. For asynchronous loading, use `createReactDocumentLoader` with any `DocumentSource`. The loader resolves the document and then invokes the same renderer, so the component tree does not depend on whether data came from bundled JSON or HTTP.

```ts
import {
  createReactRenderer,
  createReactDocumentLoader,
} from "@momken/sdui-react";
import {
  createJsonDocumentRegistry,
  createJsonDocumentSource,
} from "@momken/sdui-json";

const registry = createJsonDocumentRegistry([
  { id: "profile", document: profileJson },
]);
const source = createJsonDocumentSource(registry);
const render = createReactRenderer(React, componentRegistry);
const loadAndRender = createReactDocumentLoader(source, render);

const element = await loadAndRender("profile");
```

For HTTP, create an API client with `createSduiApiClient` and wrap it with `createApiDocumentSource` from `@momken/sdui-api-client`. Both adapters implement the same core `DocumentSource` contract. The source is selected by trusted application configuration, never by untrusted document payloads.

## Security

Documents are validated at the source boundary. Components still resolve only through the application-owned registry; server payloads cannot supply executable code, component implementations, or event callbacks.
