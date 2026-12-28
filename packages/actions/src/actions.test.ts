import { describe, expect, it } from "vitest";
import {
  getAuthorizationAffordance,
  getReadyWorkflowSteps,
  parseActionDefinition,
  parseActionRequest,
  parseWorkflowDefinition,
  validateActionInput,
} from "./index.js";

const localized = { en: "Approve purchase", ar: "اعتماد الشراء" };

const definition = {
  actionVersion: "1.0",
  id: "purchase.approve",
  label: localized,
  permission: "purchases.approve",
  input: [
    { name: "reason", type: "string", required: true, maxLength: 240 },
    { name: "approvedAmount", type: "number", required: true, min: 1 },
    { name: "currency", type: "enum", required: true, options: ["YER", "USD"] },
  ],
  idempotency: "required",
};

const workflow = {
  workflowVersion: "1.0",
  id: "purchase-approval",
  title: localized,
  steps: [
    { id: "review", actionId: "purchase.review" },
    {
      id: "approve",
      actionId: "purchase.approve",
      dependsOn: ["review"],
      approval: { required: true, permission: "purchases.second-approval" },
    },
    { id: "notify", actionId: "purchase.notify", dependsOn: ["approve"] },
  ],
};

describe("action contracts", () => {
  it("parses declarative action definitions with permission and idempotency requirements", () => {
    expect(parseActionDefinition(definition).id).toBe("purchase.approve");
  });

  it("rejects unsafe action identifiers and permission names", () => {
    expect(() =>
      parseActionDefinition({ ...definition, id: "../approve" }),
    ).toThrow();
    expect(() =>
      parseActionDefinition({ ...definition, permission: " " }),
    ).toThrow();
  });

  it("rejects duplicate input names and malformed constraints", () => {
    expect(() =>
      parseActionDefinition({
        ...definition,
        input: [
          { name: "reason", type: "string" },
          { name: "reason", type: "number" },
        ],
      }),
    ).toThrow();
    expect(() =>
      parseActionDefinition({
        ...definition,
        input: [{ name: "amount", type: "number", min: 10, max: 1 }],
      }),
    ).toThrow();
  });

  it("validates action input and rejects unknown fields", () => {
    expect(
      validateActionInput(parseActionDefinition(definition), {
        reason: "Within budget",
        approvedAmount: 250,
        currency: "YER",
      }),
    ).toEqual({
      valid: true,
      values: {
        reason: "Within budget",
        approvedAmount: 250,
        currency: "YER",
      },
      errors: {},
    });
    expect(
      validateActionInput(parseActionDefinition(definition), {
        reason: "x".repeat(241),
        approvedAmount: 0,
        currency: "EUR",
        admin: true,
      }).valid,
    ).toBe(false);
  });

  it("requires an idempotency key when the action definition requires one", () => {
    const action = parseActionDefinition(definition);
    expect(() =>
      parseActionRequest(action, {
        requestId: "req-1",
        actionId: action.id,
        input: {},
      }),
    ).toThrow();
  });
});

describe("workflow contracts", () => {
  it("parses a dependency-ordered workflow with an approval gate", () => {
    const parsed = parseWorkflowDefinition(workflow);
    expect(parsed.steps).toHaveLength(3);
    expect(parsed.steps[1]?.approval?.required).toBe(true);
  });

  it("rejects unknown dependencies, duplicate steps, and cycles", () => {
    expect(() =>
      parseWorkflowDefinition({
        ...workflow,
        steps: [{ id: "one", actionId: "x", dependsOn: ["missing"] }],
      }),
    ).toThrow();
    expect(() =>
      parseWorkflowDefinition({
        ...workflow,
        steps: [
          { id: "same", actionId: "x" },
          { id: "same", actionId: "y" },
        ],
      }),
    ).toThrow();
    expect(() =>
      parseWorkflowDefinition({
        ...workflow,
        steps: [
          { id: "one", actionId: "x", dependsOn: ["two"] },
          { id: "two", actionId: "y", dependsOn: ["one"] },
        ],
      }),
    ).toThrow();
  });

  it("returns only steps whose dependencies are completed", () => {
    const parsed = parseWorkflowDefinition(workflow);
    expect(getReadyWorkflowSteps(parsed, [])).toEqual(["review"]);
    expect(getReadyWorkflowSteps(parsed, ["review"])).toEqual(["approve"]);
    expect(getReadyWorkflowSteps(parsed, ["review", "approve"])).toEqual([
      "notify",
    ]);
  });

  it("rejects completed step identifiers that do not belong to the workflow", () => {
    const parsed = parseWorkflowDefinition(workflow);
    expect(() => getReadyWorkflowSteps(parsed, ["unknown"])).toThrow();
  });
});

describe("authorization affordances", () => {
  it("uses a server-issued capability snapshot only to decide UI availability", () => {
    expect(
      getAuthorizationAffordance(
        {
          subjectId: "user-1",
          permissions: ["purchases.approve"],
          issuedAt: 100,
          expiresAt: 200,
        },
        "user-1",
        "purchases.approve",
        150,
      ),
    ).toBe(true);
  });

  it("fails closed for expired, mismatched, or missing capability snapshots", () => {
    const snapshot = {
      subjectId: "user-1",
      permissions: ["purchases.approve"],
      issuedAt: 100,
      expiresAt: 200,
    };
    expect(
      getAuthorizationAffordance(snapshot, "user-1", "purchases.approve", 200),
    ).toBe(false);
    expect(
      getAuthorizationAffordance(snapshot, "user-2", "purchases.approve", 150),
    ).toBe(false);
    expect(
      getAuthorizationAffordance(snapshot, "user-1", "purchases.delete", 150),
    ).toBe(false);
  });
});
