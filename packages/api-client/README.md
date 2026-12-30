# @momken/sdui-api-client

A framework-agnostic HTTP client for the Momken Server-Driven UI API contract.

## Shared document source

Wrap the client with `createApiDocumentSource(client)` to implement the core `DocumentSource` contract. This lets React and other runtimes use the same document-loading interface for HTTP and JSON sources.

```ts
const client = createSduiApiClient({ baseUrl: "https://api.example.com/v1" });
const source = createApiDocumentSource(client);
const document = await source.getDocument("profile", {
  signal: abortController.signal,
});
```

The API client validates returned documents and checks that the returned document ID matches the requested ID. Authentication headers remain application-owned.
