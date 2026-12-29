# @momken/sdui-nestjs

Optional NestJS adapter for serving validated server-driven UI documents and dispatching trusted application actions.

## Compatibility

- NestJS 10 and 11 are supported through the host application's `@nestjs/common` decorators.
- This package does not import or declare a NestJS runtime dependency. The host passes its decorators, keeping NestJS optional and the core protocol framework-agnostic.
- Node.js 22+, TypeScript 5.9+, and the repository's pnpm workspace are the supported development baseline.

## Register the module

Pass the decorators exported by `@nestjs/common`. Authentication and tenant guards remain owned by the application.

```ts
import * as nest from "@nestjs/common";
import { createNestSduiModule, NestSduiService } from "@momken/sdui-nestjs";

const service = new NestSduiService({
  documents: {
    async get(documentId, context) {
      // Load the document using the host application's tenant-aware repository.
      return documentRepository.findForRequest(documentId, context);
    },
  },
  actions: [
    {
      definition: {
        actionVersion: "1.0",
        id: "employees.create",
        label: { en: "Create employee", ar: "إنشاء موظف" },
        permission: "employees.create",
        input: [
          { name: "name", type: "string", required: true, maxLength: 120 },
        ],
        idempotency: "required",
        destructive: false,
        audit: true,
      },
      execute: (input, context, request) =>
        employeeService.create(input, context, request),
    },
  ],
  createContext: (request) => ({
    request,
    principal: request.user,
    tenantId: request.user.tenantId,
  }),
  authorizeDocument: (context, documentId) =>
    authorizationService.assertCanReadUi(context, documentId),
  authorizeAction: (context, definition, request) =>
    authorizationService.assertCanExecute(context, definition, request),
  audit: (event, context) => auditService.record(event, context),
});

const SduiModule = createNestSduiModule({
  common: nest,
  service,
  guards: [nest.AuthGuard],
});

@Module({ imports: [SduiModule] })
export class AppModule {}
```

The example is illustrative: replace the repository, user, authorization, audit, and guard references with the host application's real implementations.

## Integration testing

The package includes an HTTP integration test against a real NestJS 11 application
using `@nestjs/testing` and Supertest. It exercises route registration, guard
execution, validated document responses, action dispatch, and HTTP error mapping.
NestJS 10 remains within the decorator adapter's intended compatibility range; run
the same integration suite against the host application's exact NestJS major before
upgrading a production service.

Run the adapter tests from the repository root:

```bash
pnpm --filter @momken/sdui-nestjs test
```

## Built-in endpoints

| Method | Path                          | Purpose                                                                                                           |
| ------ | ----------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| GET    | `/sdui/documents/:documentId` | Authorize and return a validated protocol v1.0 document.                                                          |
| POST   | `/sdui/actions/:actionId`     | Validate a registered action request, authorize it, execute the trusted handler, and audit successful completion. |

Use `createNestSduiController(common, guards)` directly when the application wants to register the controller in its own module. The service can also be used without the generated controller.

## Action request

```json
{
  "requestId": "request-2026-0001",
  "actionId": "employees.create",
  "idempotencyKey": "employee-create-2026-0001",
  "input": { "name": "Mona" }
}
```

The route action ID must match the body action ID. The request is checked against the registered action definition, including input types, required fields, allowed values, and idempotency policy.

## Security contract

- The host application owns authentication, session handling, tenant resolution, guards, and authorization policies.
- `createContext` must derive principal and tenant from trusted server-side request state. Never accept client-supplied principal or tenant identifiers as authority.
- Authorization callbacks run before document retrieval or action execution. They must enforce tenant, record, field, and permission checks appropriate to the operation.
- Action handlers are registered by trusted application code. The server document cannot register or supply executable handlers.
- The adapter validates documents with `parseUiDocument` before returning them and validates action requests with the shared action contract.
- Idempotency storage, audit durability, transactions, rate limits, and workflow state remain responsibilities of the host application.
- Do not treat hidden controls, permission snapshots, or client-side validation as authorization.
- Configure NestJS validation, exception filters, request limits, and transport security according to the host application's standards.

## Error behavior

Invalid action requests return HTTP 400 when Nest's `HttpException` is supplied. Unknown documents/actions return 404. Invalid stored UI documents return 500. Authorization errors are passed through so the host's guards and exception filters can map them to its standard 401/403 responses.

## Framework boundaries

This package depends on `@momken/sdui-core` and `@momken/sdui-actions`, not the React runtime. It has no database, ORM, HTTP client, or NestJS runtime dependency. Applications may replace the generated controller or call `NestSduiService` from their own endpoints.
