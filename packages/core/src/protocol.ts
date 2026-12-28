import { z } from "zod";

/**
 * Protocol version is explicit so clients can negotiate compatibility.
 * The server payload is declarative data and must never contain executable code.
 */
export const UiActionSchema = z.object({
  id: z.string().min(1),
  type: z.enum(["submit", "navigate", "refresh", "invoke"]),
  label: z.string().optional(),
  target: z.string().optional(),
  payload: z.record(z.string(), z.unknown()).optional(),
});

export type UiAction = z.infer<typeof UiActionSchema>;

export const UiNodeSchema: z.ZodType<{
  id: string;
  component: string;
  props?: Record<string, unknown>;
  children?: UiNode[];
  actions?: UiAction[];
}> = z.lazy(() =>
  z.object({
    id: z.string().min(1),
    component: z.string().min(1),
    props: z.record(z.string(), z.unknown()).optional(),
    children: z.array(UiNodeSchema).optional(),
    actions: z.array(UiActionSchema).optional(),
  }),
);

export type UiNode = z.infer<typeof UiNodeSchema>;

export const UiDocumentSchema = z.object({
  protocolVersion: z.literal("1.0"),
  id: z.string().min(1),
  locale: z.string().min(2),
  direction: z.enum(["ltr", "rtl", "auto"]),
  theme: z.object({
    mode: z.enum(["light", "dark", "system"]).default("system"),
    brand: z.string().optional(),
    density: z.enum(["compact", "comfortable", "spacious"]).default("comfortable"),
  }).default({}),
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
