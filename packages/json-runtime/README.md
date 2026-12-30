# @momken/sdui-json

Parse and validate declarative SDUI documents from JSON text or decoded JSON values, then register them in an immutable in-memory registry.

## Async document source

Use `createJsonDocumentSource(registry)` to expose the registry through the shared `DocumentSource` contract from `@momken/sdui-core`. Missing IDs reject with `DocumentSourceNotFoundError`.

```ts
const registry = createJsonDocumentRegistry([
  { id: "profile", document: profileJson },
]);
const source = createJsonDocumentSource(registry);
const document = await source.getDocument("profile");
```

This source is local and does not perform network requests. Use `@momken/sdui-api-client` for HTTP-backed documents.
