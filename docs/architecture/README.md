# Architecture

## System boundaries

```text
Server / Backend
  ├─ UI definition and metadata API
  ├─ Data queries and mutations
  ├─ Authentication, tenant isolation, record/field authorization
  └─ Action authorization and audit
           │ JSON protocol
           ▼
@momken/sdui-core (framework-agnostic)
  ├─ Protocol types and Zod schemas
  ├─ Versioning and compatibility
  └─ Document validation
           │
           ▼
Client runtime (React first)
  ├─ JSON / HTTP API document source adapters
  ├─ Explicit component registry
  ├─ Renderer and state lifecycle
  └─ Accessible interaction primitives
           │
           ▼
Design system (framework-agnostic tokens, React components)
  ├─ Semantic CSS design tokens
  ├─ Theme engine and brand scopes
  ├─ Accessible primitives and enterprise components
  └─ RTL/LTR, density, and localization
```

## Architectural invariants

- Core is framework-agnostic and has no React or DOM dependency.
- Server payloads are data, never executable code.
- A component can render only if it is registered by the application.
- A client-side hidden/disabled control is not an authorization boundary.
- The server authorizes every read, mutation, and action independently.
- Protocol versions are explicit and compatibility is tested.
- Tenant, record, and field authorization remain server-side responsibilities.
- Design tokens are framework-agnostic CSS variables; React is not a dependency of the token package.
- Direction is expressed through native `dir` and CSS logical properties, not duplicated LTR/RTL token sets.

## Initial package boundaries

| Package                     | Responsibility                                       | Depends on               |
| --------------------------- | ---------------------------------------------------- | ------------------------ |
| @momken/sdui-core           | Protocol schema, types, parsing                      | Zod                      |
| @momken/sdui-json           | Static JSON document parsing and registry             | Core                     |
| @momken/sdui-api-client     | Framework-neutral HTTP API client                     | Core, Actions             |
| @momken/sdui-react          | React renderer and registry                          | Core, React              |
| @momken/sdui-tokens         | Semantic CSS tokens                                  | None                     |
| @momken/sdui-theme          | Theme resolution, scoped brand/density configuration | Tokens                   |
| @momken/sdui-primitives     | Accessible low-level UI                              | React, Radix, tokens     |
| @momken/sdui-components     | Shared enterprise components                         | Primitives, tokens       |
| @momken/sdui-forms          | Dynamic form runtime                                 | Core, React              |
| @momken/sdui-tables         | Data-grid runtime                                    | Core, React              |
| @momken/sdui-lov            | List-of-values and reference picker                  | Core, React              |
| @momken/sdui-nestjs         | NestJS controllers and action adapter                | Core, Actions, NestJS    |
| @momken/sdui-adapter-nestjs | NestJS integration                                   | Server contracts, NestJS |

The JSON runtime and HTTP API client are implemented as framework-neutral adapters. The NestJS adapter is optional and can be used alongside either. Other listed packages are target boundaries, not a claim that they already exist.

## UI document safety

The protocol permits a finite set of node types, component identifiers, JSON-compatible props, and declarative actions. It explicitly excludes JavaScript source, function bodies, arbitrary URLs as module imports, raw event handlers, and executable templates. All action identifiers are resolved against server-owned handlers and authorized per request.
