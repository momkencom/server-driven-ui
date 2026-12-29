# @momken/sdui-json

Load and validate protocol v1.0 UI documents from JSON without requiring a backend or a network connection.

```ts
import {
  createJsonDocumentRegistry,
  parseJsonDocument,
} from "@momken/sdui-json";

const document = parseJsonDocument(
  await readFile("./employees.sdui.json", "utf8"),
);
const registry = createJsonDocumentRegistry([{ id: document.id, document }]);
const selected = registry.get("employees");
```

The package accepts JSON text or an already decoded JSON value and always validates it through `@momken/sdui-core`. The registry rejects duplicate IDs and mismatches between registry keys and document IDs.

JSON documents are declarative only. They cannot supply executable component implementations or action handlers. Static JSON alone does not provide remote queries, authorization, or mutations; use `@momken/sdui-api-client` when those capabilities are required.
