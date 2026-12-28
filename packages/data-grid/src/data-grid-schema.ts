import { JsonValueSchema, UiActionSchema } from "@momken/sdui-core";
import { z } from "zod";

export const GridLocalizedTextSchema = z
  .object({
    en: z.string().min(1),
    ar: z.string().min(1),
  })
  .strict();

const GridColumnBase = {
  id: z.string().regex(/^[A-Za-z][A-Za-z0-9_-]{0,63}$/),
  field: z.string().regex(/^[A-Za-z][A-Za-z0-9_]{0,63}$/),
  label: GridLocalizedTextSchema,
  sortable: z.boolean().default(false),
  filterable: z.boolean().default(false),
  hidden: z.boolean().default(false),
  width: z.number().int().min(48).max(1200).optional(),
};

export const GridColumnSchema = z
  .object({
    ...GridColumnBase,
    type: z.enum(["text", "number", "date", "boolean", "select"]),
    options: z
      .array(
        z
          .object({
            value: z.string().min(1).max(128),
            label: GridLocalizedTextSchema,
          })
          .strict(),
      )
      .min(1)
      .max(200)
      .optional(),
  })
  .strict()
  .superRefine((column, context) => {
    if (column.type === "select" && !column.options) {
      context.addIssue({
        code: "custom",
        path: ["options"],
        message: "Select columns require declared options.",
      });
    }
    if (column.type !== "select" && column.options) {
      context.addIssue({
        code: "custom",
        path: ["options"],
        message: "Only select columns may declare options.",
      });
    }
    if (column.options) {
      const values = column.options.map((option) => option.value);
      if (new Set(values).size !== values.length) {
        context.addIssue({
          code: "custom",
          path: ["options"],
          message: "Select option values must be unique.",
        });
      }
    }
  });

export const DataGridSchema = z
  .object({
    gridVersion: z.literal("1.0"),
    id: z.string().regex(/^[A-Za-z][A-Za-z0-9_-]{0,63}$/),
    rowIdField: z.string().regex(/^[A-Za-z][A-Za-z0-9_]{0,63}$/),
    title: GridLocalizedTextSchema,
    columns: z.array(GridColumnSchema).min(1).max(100),
    defaultPageSize: z.number().int().min(1).max(200),
    pageSizeOptions: z.array(z.number().int().min(1).max(200)).min(1).max(10),
    rowActions: z.array(UiActionSchema.strict()).max(20).optional(),
    bulkActions: z.array(UiActionSchema.strict()).max(20).optional(),
  })
  .strict()
  .superRefine((grid, context) => {
    const ids = grid.columns.map((column) => column.id);
    const fields = grid.columns.map((column) => column.field);
    if (new Set(ids).size !== ids.length) {
      context.addIssue({
        code: "custom",
        path: ["columns"],
        message: "Column ids must be unique.",
      });
    }
    if (new Set(fields).size !== fields.length) {
      context.addIssue({
        code: "custom",
        path: ["columns"],
        message: "Column fields must be unique.",
      });
    }
    if (new Set(grid.pageSizeOptions).size !== grid.pageSizeOptions.length) {
      context.addIssue({
        code: "custom",
        path: ["pageSizeOptions"],
        message: "Page size options must be unique.",
      });
    }
    if (!grid.pageSizeOptions.includes(grid.defaultPageSize)) {
      context.addIssue({
        code: "custom",
        path: ["defaultPageSize"],
        message: "Default page size must be one of the declared options.",
      });
    }
  });

export type GridLocalizedText = z.infer<typeof GridLocalizedTextSchema>;
export type GridColumn = z.infer<typeof GridColumnSchema>;
export type DataGrid = z.infer<typeof DataGridSchema>;

export const GridSortSchema = z
  .object({
    field: z.string().min(1).max(64),
    direction: z.enum(["asc", "desc"]),
  })
  .strict();

export const GridFilterSchema = z
  .object({
    field: z.string().min(1).max(64),
    operator: z.enum([
      "eq",
      "contains",
      "startsWith",
      "endsWith",
      "gt",
      "gte",
      "lt",
      "lte",
      "in",
      "isEmpty",
      "isNotEmpty",
    ]),
    value: JsonValueSchema.optional(),
  })
  .strict()
  .superRefine((filter, context) => {
    const noValue =
      filter.operator === "isEmpty" || filter.operator === "isNotEmpty";
    if (!noValue && filter.value === undefined) {
      context.addIssue({
        code: "custom",
        path: ["value"],
        message: "This filter operator requires a value.",
      });
    }
    if (filter.operator === "in" && !Array.isArray(filter.value)) {
      context.addIssue({
        code: "custom",
        path: ["value"],
        message: "The in operator requires an array value.",
      });
    }
  });

export const GridQuerySchema = z
  .object({
    page: z.number().int().min(1).max(1_000_000).default(1),
    pageSize: z.number().int().min(1).max(200),
    search: z.string().max(200).default(""),
    sort: z.array(GridSortSchema).max(3).default([]),
    filters: z.array(GridFilterSchema).max(20).default([]),
  })
  .strict();

export const GridResponseSchema = z
  .object({
    rows: z.array(z.record(z.string(), JsonValueSchema)),
    total: z.number().int().min(0).max(Number.MAX_SAFE_INTEGER),
    page: z.number().int().min(1).max(1_000_000),
    pageSize: z.number().int().min(1).max(200),
  })
  .strict()
  .superRefine((response, context) => {
    if (response.rows.length > response.pageSize) {
      context.addIssue({
        code: "custom",
        path: ["rows"],
        message: "A page cannot contain more rows than its page size.",
      });
    }
  });

export type GridSort = z.infer<typeof GridSortSchema>;
export type GridFilter = z.infer<typeof GridFilterSchema>;
export type GridQuery = z.infer<typeof GridQuerySchema>;
export type GridResponse = z.infer<typeof GridResponseSchema>;

export function parseDataGridSchema(input: unknown): DataGrid {
  return DataGridSchema.parse(input);
}

export function validateGridResponse(input: unknown): GridResponse {
  return GridResponseSchema.parse(input);
}
