import { z } from "zod";

const IdentifierSchema = z.string().regex(/^[A-Za-z][A-Za-z0-9_.:-]{0,95}$/);
const PermissionSchema = z.string().regex(/^[A-Za-z][A-Za-z0-9_.:-]{0,127}$/);

export const ActionLocalizedTextSchema = z
  .object({
    en: z.string().min(1).max(240),
    ar: z.string().min(1).max(240),
  })
  .strict();

const InputFieldBase = {
  name: z.string().regex(/^[A-Za-z][A-Za-z0-9_-]{0,63}$/),
  label: ActionLocalizedTextSchema.optional(),
  required: z.boolean().default(false),
};

const StringInputFieldSchema = z
  .object({
    ...InputFieldBase,
    type: z.literal("string"),
    minLength: z.number().int().min(0).max(10000).optional(),
    maxLength: z.number().int().min(1).max(10000).optional(),
  })
  .strict()
  .superRefine((field, context) => {
    if (
      field.minLength !== undefined &&
      field.maxLength !== undefined &&
      field.minLength > field.maxLength
    ) {
      context.addIssue({
        code: "custom",
        path: ["maxLength"],
        message: "minLength cannot exceed maxLength.",
      });
    }
  });

const NumberInputFieldSchema = z
  .object({
    ...InputFieldBase,
    type: z.literal("number"),
    min: z.number().finite().optional(),
    max: z.number().finite().optional(),
  })
  .strict()
  .superRefine((field, context) => {
    if (
      field.min !== undefined &&
      field.max !== undefined &&
      field.min > field.max
    ) {
      context.addIssue({
        code: "custom",
        path: ["max"],
        message: "min cannot exceed max.",
      });
    }
  });

const BooleanInputFieldSchema = z
  .object({
    ...InputFieldBase,
    type: z.literal("boolean"),
  })
  .strict();

const EnumInputFieldSchema = z
  .object({
    ...InputFieldBase,
    type: z.literal("enum"),
    options: z.array(z.string().min(1).max(128)).min(1).max(100),
  })
  .strict()
  .superRefine((field, context) => {
    if (new Set(field.options).size !== field.options.length) {
      context.addIssue({
        code: "custom",
        path: ["options"],
        message: "Enum options must be unique.",
      });
    }
  });

export const ActionInputFieldSchema = z.discriminatedUnion("type", [
  StringInputFieldSchema,
  NumberInputFieldSchema,
  BooleanInputFieldSchema,
  EnumInputFieldSchema,
]);

export const ActionDefinitionSchema = z
  .object({
    actionVersion: z.literal("1.0"),
    id: IdentifierSchema,
    label: ActionLocalizedTextSchema,
    permission: PermissionSchema,
    input: z.array(ActionInputFieldSchema).max(100).default([]),
    idempotency: z.enum(["required", "optional", "none"]).default("required"),
    destructive: z.boolean().default(false),
    audit: z.boolean().default(true),
  })
  .strict()
  .superRefine((definition, context) => {
    const names = definition.input.map((field) => field.name);
    if (new Set(names).size !== names.length) {
      context.addIssue({
        code: "custom",
        path: ["input"],
        message: "Action input field names must be unique.",
      });
    }
  });

export const ActionRequestSchema = z
  .object({
    requestId: z.string().min(1).max(128),
    actionId: IdentifierSchema,
    input: z.record(z.string(), z.unknown()).default({}),
    idempotencyKey: z.string().min(16).max(128).optional(),
    recordId: z.string().min(1).max(256).optional(),
  })
  .strict();

export const ActionResultSchema = z
  .object({
    requestId: z.string().min(1).max(128),
    status: z.enum([
      "accepted",
      "pending_approval",
      "completed",
      "rejected",
      "failed",
    ]),
    result: z.unknown().optional(),
    errorCode: z
      .string()
      .regex(/^[A-Z][A-Z0-9_]{1,63}$/)
      .optional(),
  })
  .strict()
  .superRefine((result, context) => {
    if (result.status === "failed" && !result.errorCode) {
      context.addIssue({
        code: "custom",
        path: ["errorCode"],
        message: "Failed actions must include a stable error code.",
      });
    }
    if (result.status !== "failed" && result.errorCode) {
      context.addIssue({
        code: "custom",
        path: ["errorCode"],
        message: "Only failed actions may include an error code.",
      });
    }
  });

export const WorkflowApprovalSchema = z
  .object({
    required: z.literal(true),
    permission: PermissionSchema,
  })
  .strict();

export const WorkflowStepSchema = z
  .object({
    id: z.string().regex(/^[A-Za-z][A-Za-z0-9_-]{0,63}$/),
    actionId: IdentifierSchema,
    dependsOn: z
      .array(z.string().regex(/^[A-Za-z][A-Za-z0-9_-]{0,63}$/))
      .max(50)
      .default([]),
    approval: WorkflowApprovalSchema.optional(),
  })
  .strict()
  .superRefine((step, context) => {
    if (step.dependsOn.includes(step.id)) {
      context.addIssue({
        code: "custom",
        path: ["dependsOn"],
        message: "A workflow step cannot depend on itself.",
      });
    }
    if (new Set(step.dependsOn).size !== step.dependsOn.length) {
      context.addIssue({
        code: "custom",
        path: ["dependsOn"],
        message: "Workflow step dependencies must be unique.",
      });
    }
  });

export const WorkflowDefinitionSchema = z
  .object({
    workflowVersion: z.literal("1.0"),
    id: z.string().regex(/^[A-Za-z][A-Za-z0-9_-]{0,63}$/),
    title: ActionLocalizedTextSchema,
    steps: z.array(WorkflowStepSchema).min(1).max(100),
  })
  .strict()
  .superRefine((workflow, context) => {
    const ids = workflow.steps.map((step) => step.id);
    const known = new Set(ids);
    if (known.size !== ids.length) {
      context.addIssue({
        code: "custom",
        path: ["steps"],
        message: "Workflow step identifiers must be unique.",
      });
    }

    workflow.steps.forEach((step, index) => {
      for (const dependency of step.dependsOn) {
        if (!known.has(dependency)) {
          context.addIssue({
            code: "custom",
            path: ["steps", index, "dependsOn"],
            message: `Unknown workflow dependency: ${dependency}.`,
          });
        }
      }
    });

    const byId = new Map(workflow.steps.map((step) => [step.id, step]));
    const visiting = new Set<string>();
    const visited = new Set<string>();
    const visit = (id: string): boolean => {
      if (visiting.has(id)) return false;
      if (visited.has(id)) return true;
      visiting.add(id);
      const step = byId.get(id);
      for (const dependency of step?.dependsOn ?? []) {
        if (byId.has(dependency) && !visit(dependency)) return false;
      }
      visiting.delete(id);
      visited.add(id);
      return true;
    };

    for (const id of ids) {
      if (!visit(id)) {
        context.addIssue({
          code: "custom",
          path: ["steps"],
          message: "Workflow dependencies must form a directed acyclic graph.",
        });
        break;
      }
    }
  });

export const AuthorizationSnapshotSchema = z
  .object({
    subjectId: z.string().min(1).max(256),
    permissions: z.array(PermissionSchema).max(1000),
    issuedAt: z.number().int().nonnegative(),
    expiresAt: z.number().int().positive(),
  })
  .strict()
  .superRefine((snapshot, context) => {
    if (snapshot.expiresAt <= snapshot.issuedAt) {
      context.addIssue({
        code: "custom",
        path: ["expiresAt"],
        message: "Authorization snapshot expiry must follow issue time.",
      });
    }
    if (new Set(snapshot.permissions).size !== snapshot.permissions.length) {
      context.addIssue({
        code: "custom",
        path: ["permissions"],
        message: "Authorization permissions must be unique.",
      });
    }
  });

export type ActionInputField = z.infer<typeof ActionInputFieldSchema>;
export type ActionDefinition = z.infer<typeof ActionDefinitionSchema>;
export type ActionRequest = z.infer<typeof ActionRequestSchema>;
export type ActionResult = z.infer<typeof ActionResultSchema>;
export type WorkflowStep = z.infer<typeof WorkflowStepSchema>;
export type WorkflowDefinition = z.infer<typeof WorkflowDefinitionSchema>;
export type AuthorizationSnapshot = z.infer<typeof AuthorizationSnapshotSchema>;

export function parseActionDefinition(input: unknown): ActionDefinition {
  return ActionDefinitionSchema.parse(input);
}

export function parseWorkflowDefinition(input: unknown): WorkflowDefinition {
  return WorkflowDefinitionSchema.parse(input);
}
