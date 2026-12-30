import { z } from "zod";

export const LovLocalizedTextSchema = z
  .object({ en: z.string().min(1), ar: z.string().min(1) })
  .strict();

export const LovOptionSchema = z
  .object({
    value: z.string().min(1).max(256),
    label: LovLocalizedTextSchema,
    description: LovLocalizedTextSchema.optional(),
    disabled: z.boolean().optional(),
  })
  .strict();

const StaticLovSourceSchema = z
  .object({
    kind: z.literal("static"),
    options: z.array(LovOptionSchema).min(1).max(500),
  })
  .strict()
  .superRefine((source, context) => {
    const values = source.options.map((option) => option.value);
    if (new Set(values).size !== values.length) {
      context.addIssue({
        code: "custom",
        path: ["options"],
        message: "Static LOV option values must be unique.",
      });
    }
  });

const RemoteLovSourceSchema = z
  .object({
    kind: z.literal("remote"),
    sourceId: z.string().regex(/^[A-Za-z][A-Za-z0-9_.:-]{0,95}$/),
    pageSize: z.number().int().min(1).max(50).default(20),
    cacheTtlMs: z.number().int().min(0).max(300000).default(30000),
  })
  .strict();

const LovDependencySchema = z
  .object({
    field: z.string().regex(/^[A-Za-z][A-Za-z0-9_.-]{0,95}$/),
    parameter: z.string().regex(/^[A-Za-z][A-Za-z0-9_-]{0,63}$/),
  })
  .strict();

export const LovFieldSchema = z
  .object({
    lovVersion: z.literal("1.0"),
    id: z.string().regex(/^[A-Za-z][A-Za-z0-9_-]{0,63}$/),
    label: LovLocalizedTextSchema,
    description: LovLocalizedTextSchema.optional(),
    selection: z.enum(["single", "multiple"]),
    required: z.boolean().default(false),
    searchable: z.boolean().default(false),
    minSelections: z.number().int().min(0).max(100).optional(),
    maxSelections: z.number().int().min(1).max(100).optional(),
    dependsOn: z.array(LovDependencySchema).max(10).optional(),
    source: z.discriminatedUnion("kind", [
      StaticLovSourceSchema,
      RemoteLovSourceSchema,
    ]),
  })
  .strict()
  .superRefine((field, context) => {
    if (field.selection === "single" && (field.minSelections ?? 0) > 1) {
      context.addIssue({
        code: "custom",
        path: ["minSelections"],
        message: "Single-select fields cannot require more than one value.",
      });
    }
    if (
      field.minSelections !== undefined &&
      field.maxSelections !== undefined &&
      field.minSelections > field.maxSelections
    ) {
      context.addIssue({
        code: "custom",
        path: ["maxSelections"],
        message: "minSelections cannot exceed maxSelections.",
      });
    }
    const dependencies = field.dependsOn ?? [];
    if (
      new Set(dependencies.map((dependency) => dependency.field)).size !==
      dependencies.length
    ) {
      context.addIssue({
        code: "custom",
        path: ["dependsOn"],
        message: "Dependency fields must be unique.",
      });
    }
    if (
      new Set(dependencies.map((dependency) => dependency.parameter)).size !==
      dependencies.length
    ) {
      context.addIssue({
        code: "custom",
        path: ["dependsOn"],
        message: "Dependency parameters must be unique.",
      });
    }
    if (field.source.kind === "static" && dependencies.length > 0) {
      context.addIssue({
        code: "custom",
        path: ["dependsOn"],
        message: "Static LOV sources cannot declare remote dependencies.",
      });
    }
  });

export const LovPageSchema = z
  .object({
    items: z.array(LovOptionSchema).max(50),
    nextCursor: z.string().max(512).optional(),
    hasMore: z.boolean(),
  })
  .strict()
  .superRefine((page, context) => {
    const values = page.items.map((item) => item.value);
    if (new Set(values).size !== values.length) {
      context.addIssue({
        code: "custom",
        path: ["items"],
        message: "LOV page item values must be unique.",
      });
    }
    if (page.hasMore && !page.nextCursor) {
      context.addIssue({
        code: "custom",
        path: ["nextCursor"],
        message: "A page with more results must include nextCursor.",
      });
    }
  });

export type LovLocalizedText = z.infer<typeof LovLocalizedTextSchema>;
export type LovOption = z.infer<typeof LovOptionSchema>;
export type LovField = z.infer<typeof LovFieldSchema>;
export type LovPage = z.infer<typeof LovPageSchema>;
export type LovDependency = z.infer<typeof LovDependencySchema>;

export function parseLovField(input: unknown): LovField {
  return LovFieldSchema.parse(input);
}
