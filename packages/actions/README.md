# @momken/sdui-actions

Framework-agnostic contracts and pure helpers for secure server-driven actions, approval workflows, and authorization-aware UI affordances.

## Action definitions

An action definition declares a stable identifier, a permission key, a typed input contract, audit behavior, and idempotency policy. It never contains executable code or a handler supplied by the server.

```ts
import {
  parseActionDefinition,
  parseActionRequest,
  validateActionInput,
} from "@momken/sdui-actions";

const approvePurchase = parseActionDefinition({
  actionVersion: "1.0",
  id: "purchase.approve",
  label: { en: "Approve purchase", ar: "اعتماد الشراء" },
  permission: "purchases.approve",
  idempotency: "required",
  destructive: false,
  audit: true,
  input: [
    {
      name: "reason",
      type: "string",
      required: true,
      maxLength: 240,
    },
    { name: "amount", type: "number", required: true, min: 1 },
  ],
});

const validation = validateActionInput(approvePurchase, {
  reason: "Within budget",
  amount: 250,
});

if (validation.valid) {
  const request = parseActionRequest(approvePurchase, {
    requestId: "request-2026-0001",
    actionId: approvePurchase.id,
    idempotencyKey: "purchase-approve-2026-0001",
    input: validation.values,
  });
  // Send request to a trusted application API; never execute it in the renderer.
}
```

## Workflow definitions

Workflows are declarative directed acyclic graphs. Each step references an application-owned action ID, may depend on earlier steps, and may declare an approval permission gate. The engine validates unique step IDs, known dependencies, and acyclic ordering.

```ts
import {
  getReadyWorkflowSteps,
  parseWorkflowDefinition,
} from "@momken/sdui-actions";

const workflow = parseWorkflowDefinition({
  workflowVersion: "1.0",
  id: "purchase-approval",
  title: { en: "Purchase approval", ar: "اعتماد المشتريات" },
  steps: [
    { id: "review", actionId: "purchase.review" },
    {
      id: "approve",
      actionId: "purchase.approve",
      dependsOn: ["review"],
      approval: {
        required: true,
        permission: "purchases.second-approval",
      },
    },
  ],
});

const ready = getReadyWorkflowSteps(workflow, ["review"]);
// ["approve"]
```

## Authorization boundary

- The API must authenticate the caller and authorize every action request, including permission, tenant, record, field, and workflow-approval checks.
- Permission snapshots are short-lived server-issued hints for hiding or disabling unavailable UI affordances only. They are not credentials, grants, or proof of authorization.
- Never trust a client-supplied subject, tenant, permission list, record identifier, or completed-step list as authorization evidence.
- Enforce idempotency atomically on the server and bind keys to the authenticated principal, tenant, action, and request payload.
- Apply server-side audit logging, rate limits, concurrency controls, and transaction boundaries for sensitive or destructive actions.
- Treat workflow completion and approval state as server-owned persisted state. The pure readiness helper is a presentation aid, not a workflow executor.

This package does not execute actions, make network requests, persist workflow state, or replace server authorization.
