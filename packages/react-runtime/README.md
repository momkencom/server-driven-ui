# @momken/sdui-react

React-compatible renderer for the Server-Driven UI protocol.

## Design

- Core remains framework-agnostic; this package consumes validated
  `UiDocument` values.
- The application passes its own React `createElement` and `Fragment` through
  a small adapter. React is not bundled or pinned by this package.
- Only components in the application-owned registry can render.
- Unknown component IDs use an application-provided fallback, or a Fragment
  that preserves their children.
- Server props cannot set event handlers, React keys/refs, children, or HTML
  injection properties.
- Node IDs become React keys; they are not trusted from the props object.
- The renderer does not execute server-provided actions. A later action-dispatch
  contract will bind declarative action descriptors to application-owned
  handlers.

## Usage

Validate the untrusted response first with `parseUiDocument` from
`@momken/sdui-core`. Then provide the React adapter and an explicit registry:

```tsx
import * as React from "react";
import {
  createComponentRegistry,
  parseUiDocument,
} from "@momken/sdui-core";
import {
  createReactRenderer,
  type ReactElementFactory,
} from "@momken/sdui-react";

const registry = createComponentRegistry({
  Page,
  Heading,
  Button,
});

const reactAdapter: ReactElementFactory<React.ElementType, React.ReactNode> = {
  Fragment: React.Fragment,
  createElement: (type, props, ...children) =>
    React.createElement(type, props, ...children),
};

const renderDocument = createReactRenderer(reactAdapter, registry, {
  renderUnknownComponent: ({ componentId, nodeId, children }) =>
    React.createElement(
      "div",
      {
        role: "status",
        "data-unknown-component": componentId,
        "data-node-id": nodeId,
      },
      ...children,
    ),
});

const document = parseUiDocument(serverResponse);
const element = renderDocument(document);
```

## Notes

- Keep registry construction in trusted application code; never populate it
  from a server response.
- Components must enforce their own prop contracts and authorization-sensitive
  behavior.
- The server remains authoritative for tenant, record, field, and action
  authorization.
- The adapter is intentionally minimal so applications can use their installed
  React version without a second React copy.
