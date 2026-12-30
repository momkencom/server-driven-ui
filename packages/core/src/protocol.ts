import { z } from "zod";

/**
 * JSON-only values keep protocol payloads declarative and serializable.
 * Functions, symbols, bigint, and other executable/runtime values are rejected.
 */
export type JsonValue =
  string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue };

export const JsonValueSchema: z.ZodType<JsonValue> = z.lazy(() =>
  z.union([
    z.string(),
    z.number().finite(),
    z.boolean(),
    z.null(),
    z.array(JsonValueSchema),
    z.record(z.string(), JsonValueSchema),
  ]),
);

export interface UiNode {
  id: string;
  component: string;
  props?: Record<string, JsonValue> | undefined;
  children?: UiNode[] | undefined;
  actions?: UiAction[] | undefined;
}

export const UiActionSchema = z.object({
  id: z.string().min(1),
  type: z.enum(["submit", "navigate", "refresh", "invoke"]),
  label: z.string().optional(),
  target: z.string().optional(),
  payload: z.record(z.string(), JsonValueSchema).optional(),
});

export type UiAction = z.infer<typeof UiActionSchema>;

export const UiNodeSchema: z.ZodType<UiNode> = z.lazy(() =>
  z.object({
    id: z.string().min(1),
    component: z.string().min(1),
    props: z.record(z.string(), JsonValueSchema).optional(),
    children: z.array(UiNodeSchema).optional(),
    actions: z.array(UiActionSchema).optional(),
  }),
);

export const UiDocumentSchema = z.object({
  protocolVersion: z.literal("1.0"),
  id: z.string().min(1),
  locale: z.string().min(2),
  direction: z.enum(["ltr", "rtl", "auto"]),
  theme: z
    .object({
      mode: z.enum(["light", "dark", "system"]).default("system"),
      brand: z.string().optional(),
      density: z
        .enum(["compact", "comfortable", "spacious"])
        .default("comfortable"),
    })
    .default({ mode: "system", density: "comfortable" }),
  root: UiNodeSchema,
});

export type UiDocument = z.infer<typeof UiDocumentSchema>;

/**
 * Parse untrusted server data at the runtime boundary.
 * Consumers should handle ZodError and never bypass this validation.
 */
export function parseUiDocument(input: unknown): UiDocument {
  return UiDocumentSchema.parse(input);
}
