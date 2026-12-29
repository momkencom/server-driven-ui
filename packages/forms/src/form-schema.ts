import { JsonValueSchema, UiActionSchema } from "@momken/sdui-core";
import { z } from "zod";

export const LocalizedTextSchema = z
  .object({
    en: z.string().min(1),
    ar: z.string().min(1),
  })
  .strict();

const ConditionSchema = z
  .object({
    field: z.string().min(1),
    operator: z.enum([
      "equals",
      "notEquals",
      "in",
      "notIn",
      "isEmpty",
      "isNotEmpty",
      "greaterThan",
      "lessThan",
    ]),
    value: JsonValueSchema.optional(),
  })
  .strict()
  .superRefine((condition, context) => {
    const requiresValue = [
      "equals",
      "notEquals",
      "in",
      "notIn",
      "greaterThan",
      "lessThan",
    ].includes(condition.operator);

    if (requiresValue && condition.value === undefined) {
      context.addIssue({
        code: "custom",
        message: "This condition operator requires a value",
        path: ["value"],
      });
    }

    if (
      ["in", "notIn"].includes(condition.operator) &&
      !Array.isArray(condition.value)
    ) {
      context.addIssue({
        code: "custom",
        message: "The in and notIn operators require an array value",
        path: ["value"],
      });
    }
  });

const FieldBase = {
  id: z.string().regex(/^[A-Za-z][A-Za-z0-9_-]*$/),
  name: z.string().regex(/^[A-Za-z][A-Za-z0-9_.-]*$/),
  label: LocalizedTextSchema,
  description: LocalizedTextSchema.optional(),
  required: z.boolean().optional(),
  defaultValue: JsonValueSchema.optional(),
  visibleWhen: ConditionSchema.optional(),
  requiredWhen: ConditionSchema.optional(),
};

const TextFieldSchema = z
  .object({
    ...FieldBase,
    type: z.literal("text"),
    minLength: z.number().int().nonnegative().optional(),
    maxLength: z.number().int().positive().optional(),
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
        message: "minLength cannot exceed maxLength",
        path: ["maxLength"],
      });
    }
  });

const NumberFieldSchema = z
  .object({
    ...FieldBase,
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
        message: "min cannot exceed max",
        path: ["max"],
      });
    }
  });

const DateFieldSchema = z
  .object({
    ...FieldBase,
    type: z.literal("date"),
  })
  .strict();

const SelectFieldSchema = z
  .object({
    ...FieldBase,
    type: z.literal("select"),
    options: z
      .array(
        z
          .object({
            value: z.string().min(1),
            label: LocalizedTextSchema,
          })
          .strict(),
      )
      .min(1),
  })
  .strict()
  .superRefine((field, context) => {
    const values = field.options.map((option) => option.value);
    if (new Set(values).size !== values.length) {
      context.addIssue({
        code: "custom",
        message: "Select option values must be unique",
        path: ["options"],
      });
    }
  });

const CheckboxFieldSchema = z
  .object({
    ...FieldBase,
    type: z.literal("checkbox"),
  })
  .strict();

export const FormFieldSchema = z.discriminatedUnion("type", [
  TextFieldSchema,
  NumberFieldSchema,
  DateFieldSchema,
  SelectFieldSchema,
  CheckboxFieldSchema,
]);

export const FormSubmitActionSchema = UiActionSchema.strict().refine(
  (action) => action.type === "submit",
  { message: "Form submitAction must use the submit action type" },
);

export const FormSchema = z
  .object({
    formVersion: z.literal("1.0"),
    id: z.string().regex(/^[A-Za-z][A-Za-z0-9_-]*$/),
    title: LocalizedTextSchema,
    description: LocalizedTextSchema.optional(),
    fields: z.array(FormFieldSchema).min(1),
    submitAction: FormSubmitActionSchema,
  })
  .strict()
  .superRefine((form, context) => {
    const ids = new Set<string>();
    const names = new Set<string>();

    form.fields.forEach((field, index) => {
      if (ids.has(field.id)) {
        context.addIssue({
          code: "custom",
          message: "Field ids must be unique",
          path: ["fields", index, "id"],
        });
      }
      if (names.has(field.name)) {
        context.addIssue({
          code: "custom",
          message: "Field names must be unique",
          path: ["fields", index, "name"],
        });
      }
      ids.add(field.id);
      names.add(field.name);
    });

    form.fields.forEach((field, index) => {
      for (const [conditionName, dependency] of [
        ["visibleWhen", field.visibleWhen?.field],
        ["requiredWhen", field.requiredWhen?.field],
      ] as const) {
        if (dependency && !names.has(dependency)) {
          context.addIssue({
            code: "custom",
            message: "Conditional field references an unknown field",
            path: ["fields", index, conditionName, "field"],
          });
        }
      }
    });
  });

export type LocalizedText = z.infer<typeof LocalizedTextSchema>;
export type FormField = z.infer<typeof FormFieldSchema>;
export type FormSchema = z.infer<typeof FormSchema>;
export type FormCondition = z.infer<typeof ConditionSchema>;

export function parseFormSchema(input: unknown): FormSchema {
  return FormSchema.parse(input);
}
