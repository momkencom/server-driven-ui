import {
  ActionRequestSchema,
  type ActionDefinition,
  type ActionInputField,
  type ActionRequest,
  type AuthorizationSnapshot,
  type WorkflowDefinition,
} from "./action-schema.js";

export interface ActionInputValidationResult {
  valid: boolean;
  values: Record<string, string | number | boolean>;
  errors: Record<string, string[]>;
}

export function validateActionInput(
  definition: ActionDefinition,
  input: Record<string, unknown>,
): ActionInputValidationResult {
  const values: Record<string, string | number | boolean> = {};
  const errors: Record<string, string[]> = {};
  const fields = new Map(definition.input.map((field) => [field.name, field]));

  const addError = (name: string, message: string) => {
    errors[name] = [...(errors[name] ?? []), message];
  };

  for (const name of Object.keys(input)) {
    if (!fields.has(name)) addError(name, "Unknown action input field.");
  }

  for (const field of definition.input) {
    const value = input[field.name];
    if (value === undefined || value === null) {
      if (field.required) addError(field.name, "This field is required.");
      continue;
    }
    validateField(field, value, addError, values);
  }

  return { valid: Object.keys(errors).length === 0, values, errors };
}

function validateField(
  field: ActionInputField,
  value: unknown,
  addError: (name: string, message: string) => void,
  values: Record<string, string | number | boolean>,
): void {
  switch (field.type) {
    case "string":
      if (typeof value !== "string") {
        addError(field.name, "Expected a string.");
        return;
      }
      if (field.minLength !== undefined && value.length < field.minLength) {
        addError(
          field.name,
          `Must contain at least ${field.minLength} characters.`,
        );
      }
      if (field.maxLength !== undefined && value.length > field.maxLength) {
        addError(
          field.name,
          `Must contain no more than ${field.maxLength} characters.`,
        );
      }
      values[field.name] = value;
      return;
    case "number":
      if (typeof value !== "number" || !Number.isFinite(value)) {
        addError(field.name, "Expected a finite number.");
        return;
      }
      if (field.min !== undefined && value < field.min) {
        addError(field.name, `Must be at least ${field.min}.`);
      }
      if (field.max !== undefined && value > field.max) {
        addError(field.name, `Must be no more than ${field.max}.`);
      }
      values[field.name] = value;
      return;
    case "boolean":
      if (typeof value !== "boolean") {
        addError(field.name, "Expected a boolean.");
        return;
      }
      values[field.name] = value;
      return;
    case "enum":
      if (typeof value !== "string" || !field.options.includes(value)) {
        addError(field.name, "Value is not an allowed option.");
        return;
      }
      values[field.name] = value;
      return;
  }
}

export function parseActionRequest(
  definition: ActionDefinition,
  input: unknown,
): ActionRequest {
  const request = ActionRequestSchema.parse(input);
  if (request.actionId !== definition.id) {
    throw new TypeError("Action request does not match its definition.");
  }
  if (definition.idempotency === "required" && !request.idempotencyKey) {
    throw new TypeError("This action requires an idempotency key.");
  }
  if (definition.idempotency === "none" && request.idempotencyKey) {
    throw new TypeError("This action does not accept an idempotency key.");
  }
  return request;
}

export function getReadyWorkflowSteps(
  workflow: WorkflowDefinition,
  completedStepIds: readonly string[],
): string[] {
  const known = new Set(workflow.steps.map((step) => step.id));
  const completed = new Set(completedStepIds);
  for (const id of completed) {
    if (!known.has(id)) {
      throw new TypeError(`Unknown completed workflow step: ${id}.`);
    }
  }
  return workflow.steps
    .filter(
      (step) =>
        !completed.has(step.id) &&
        step.dependsOn.every((dependency) => completed.has(dependency)),
    )
    .map((step) => step.id);
}

/**
 * UI affordance only. The action API must independently authorize every request.
 */
export function getAuthorizationAffordance(
  snapshot: AuthorizationSnapshot | null | undefined,
  subjectId: string,
  permission: string,
  now: number,
): boolean {
  if (!snapshot) return false;
  if (
    snapshot.subjectId !== subjectId ||
    now < snapshot.issuedAt ||
    now >= snapshot.expiresAt
  ) {
    return false;
  }
  return snapshot.permissions.includes(permission);
}
