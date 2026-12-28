# @momken/sdui-react

A React-compatible renderer for validated Server-Driven UI documents.

## Design

Core stays framework-agnostic. This package accepts an application-owned
component registry and a small adapter around the application's installed
React `createElement` and `Fragment`; it does not bundle React.

Only explicitly registered components can render. Unknown component IDs use an
application-provided fallback, or a Fragment that preserves their children.
Server props cannot provide event handlers, React keys or refs, children, or
HTML injection properties. The renderer derives React keys from node IDs.

The renderer does not execute server-provided actions. It exposes declarative
action descriptors and a host-owned dispatch callback. The exported dispatcher
matches each target and action type against a closed application allow-list.

## Usage

Validate untrusted data with `parseUiDocument` from `@momken/sdui-core`.
Create a `ReactElementFactory` adapter using the React version already
installed by your application. Register action handlers in application code;
the server can select only an explicitly allowed target and action type.

```tsx
const registry = createComponentRegistry({ Page, Heading, Button });
const dispatch = createActionDispatcher({
  "student.save": { submit: saveStudent },
});
const renderDocument = createReactRenderer(reactAdapter, registry, {
  onAction: dispatch,
  renderUnknownComponent: ({ componentId, children }) =>
    React.createElement(
      "div",
      { role: "status", "data-component": componentId },
      ...children,
    ),
});

const document = parseUiDocument(serverResponse);
const element = renderDocument(document);
```

## Security notes

- Construct the component registry in trusted application code.
- Validate the server document before rendering it.
- Components must enforce their own prop contracts.
- The server remains authoritative for tenant, record, field, and action
  authorization.
