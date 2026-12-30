import { z } from "zod";

const IdentifierSchema = z
  .string()
  .min(1)
  .max(80)
  .regex(/^[a-z][a-z0-9]*(?:[._-][a-z0-9]+)*$/);
const LocalizedTextSchema = z
  .object({
    en: z.string().trim().min(1).max(160),
    ar: z.string().trim().min(1).max(160),
  })
  .strict();

export interface RegionNode {
  type: "region";
  id: string;
  children: LayoutNode[];
}

export interface StackNode {
  type: "stack";
  id: string;
  children: LayoutNode[];
}

export interface GridPlacement {
  node: LayoutNode;
  colSpan: number;
  rowSpan: number;
}

export interface ResponsiveGridBreakpoint {
  breakpoint: string;
  columns: number;
  gap?: number | undefined;
}

export interface GridNode {
  type: "grid";
  id: string;
  columns: number;
  gap: number;
  responsive?: ResponsiveGridBreakpoint[] | undefined;
  children: GridPlacement[];
}

export interface TabsNode {
  type: "tabs";
  id: string;
  activeTabId: string;
  tabs: {
    id: string;
    label: { en: string; ar: string };
    content: LayoutNode;
  }[];
}

export interface MasterDetailNode {
  type: "master-detail";
  id: string;
  orientation: "inline" | "block";
  masterBasis: number;
  master: LayoutNode;
  detail: LayoutNode;
}

export interface WidgetNode {
  type: "widget";
  id: string;
  widgetId: string;
  colSpan?: number | undefined;
  rowSpan?: number | undefined;
}

export type LayoutNode =
  RegionNode | StackNode | GridNode | TabsNode | MasterDetailNode | WidgetNode;

let LayoutNodeSchema: z.ZodType<LayoutNode>;

const RegionNodeSchema = z
  .object({
    type: z.literal("region"),
    id: IdentifierSchema,
    children: z.array(z.lazy(() => LayoutNodeSchema)).max(100),
  })
  .strict();
const StackNodeSchema = z
  .object({
    type: z.literal("stack"),
    id: IdentifierSchema,
    children: z
      .array(z.lazy(() => LayoutNodeSchema))
      .min(1)
      .max(100),
  })
  .strict();
const GridPlacementSchema = z
  .object({
    node: z.lazy(() => LayoutNodeSchema),
    colSpan: z.number().int().min(1).max(24).default(1),
    rowSpan: z.number().int().min(1).max(100).default(1),
  })
  .strict();
const GridNodeSchema = z
  .object({
    type: z.literal("grid"),
    id: IdentifierSchema,
    columns: z.number().int().min(1).max(24),
    gap: z.number().int().min(0).max(12).default(4),
    responsive: z
      .array(
        z
          .object({
            breakpoint: IdentifierSchema,
            columns: z.number().int().min(1).max(24),
            gap: z.number().int().min(0).max(12).optional(),
          })
          .strict(),
      )
      .max(8)
      .optional(),
    children: z.array(GridPlacementSchema).min(1).max(100),
  })
  .strict();
const TabsNodeSchema = z
  .object({
    type: z.literal("tabs"),
    id: IdentifierSchema,
    activeTabId: IdentifierSchema,
    tabs: z
      .array(
        z
          .object({
            id: IdentifierSchema,
            label: LocalizedTextSchema,
            content: z.lazy(() => LayoutNodeSchema),
          })
          .strict(),
      )
      .min(1)
      .max(24),
  })
  .strict();
const MasterDetailNodeSchema = z
  .object({
    type: z.literal("master-detail"),
    id: IdentifierSchema,
    orientation: z.enum(["inline", "block"]),
    masterBasis: z.number().min(20).max(80).default(35),
    master: z.lazy(() => LayoutNodeSchema),
    detail: z.lazy(() => LayoutNodeSchema),
  })
  .strict();
const WidgetNodeSchema = z
  .object({
    type: z.literal("widget"),
    id: IdentifierSchema,
    widgetId: IdentifierSchema,
    colSpan: z.number().int().min(1).max(24).optional(),
    rowSpan: z.number().int().min(1).max(100).optional(),
  })
  .strict();

LayoutNodeSchema = z.lazy(() =>
  z.discriminatedUnion("type", [
    RegionNodeSchema,
    StackNodeSchema,
    GridNodeSchema,
    TabsNodeSchema,
    MasterDetailNodeSchema,
    WidgetNodeSchema,
  ]),
);

export { LayoutNodeSchema };

const LayoutDocumentBaseSchema = z
  .object({
    layoutVersion: z.literal("1.0"),
    id: IdentifierSchema,
    direction: z.enum(["inherit", "ltr", "rtl"]).default("inherit"),
    root: LayoutNodeSchema,
  })
  .strict();

function collectNodeIds(node: LayoutNode, ids: string[] = []): string[] {
  ids.push(node.id);
  switch (node.type) {
    case "region":
    case "stack":
      node.children.forEach((child) => collectNodeIds(child, ids));
      break;
    case "grid":
      node.children.forEach(({ node: child }) => collectNodeIds(child, ids));
      break;
    case "tabs":
      node.tabs.forEach((tab) => collectNodeIds(tab.content, ids));
      break;
    case "master-detail":
      collectNodeIds(node.master, ids);
      collectNodeIds(node.detail, ids);
      break;
    case "widget":
      break;
  }
  return ids;
}

function addTreeIssues(
  node: LayoutNode,
  context: z.RefinementCtx,
  options: { breakpoints?: Map<string, number>; widgetIds?: Set<string> } = {},
  path: (string | number)[] = ["root"],
): void {
  if (node.type === "grid") {
    for (const [index, placement] of node.children.entries()) {
      if (placement.colSpan > node.columns) {
        context.addIssue({
          code: "custom",
          message: "Grid column span cannot exceed the grid column count",
          path: [...path, "children", index, "colSpan"],
        });
      }
      addTreeIssues(placement.node, context, options, [
        ...path,
        "children",
        index,
        "node",
      ]);
    }
    const seen = new Set<string>();
    for (const [index, responsive] of (node.responsive ?? []).entries()) {
      if (seen.has(responsive.breakpoint)) {
        context.addIssue({
          code: "custom",
          message: "Responsive breakpoint entries must be unique",
          path: [...path, "responsive", index, "breakpoint"],
        });
      }
      seen.add(responsive.breakpoint);
      const maxColumns = options.breakpoints?.get(responsive.breakpoint);
      if (options.breakpoints && maxColumns === undefined) {
        context.addIssue({
          code: "custom",
          message: "Responsive layout references an unknown breakpoint",
          path: [...path, "responsive", index, "breakpoint"],
        });
      } else if (maxColumns !== undefined && responsive.columns > maxColumns) {
        context.addIssue({
          code: "custom",
          message:
            "Responsive columns cannot exceed the breakpoint column count",
          path: [...path, "responsive", index, "columns"],
        });
      }
    }
    return;
  }
  if (node.type === "region" || node.type === "stack") {
    node.children.forEach((child, index) =>
      addTreeIssues(child, context, options, [...path, "children", index]),
    );
    return;
  }
  if (node.type === "tabs") {
    const tabIds = node.tabs.map((tab) => tab.id);
    if (new Set(tabIds).size !== tabIds.length) {
      context.addIssue({
        code: "custom",
        message: "Tab identifiers must be unique within a tab group",
        path: [...path, "tabs"],
      });
    }
    if (!tabIds.includes(node.activeTabId)) {
      context.addIssue({
        code: "custom",
        message: "Active tab must reference a declared tab",
        path: [...path, "activeTabId"],
      });
    }
    node.tabs.forEach((tab, index) =>
      addTreeIssues(tab.content, context, options, [
        ...path,
        "tabs",
        index,
        "content",
      ]),
    );
    return;
  }
  if (node.type === "master-detail") {
    addTreeIssues(node.master, context, options, [...path, "master"]);
    addTreeIssues(node.detail, context, options, [...path, "detail"]);
    return;
  }
  if (
    node.type === "widget" &&
    options.widgetIds &&
    !options.widgetIds.has(node.widgetId)
  ) {
    context.addIssue({
      code: "custom",
      message: "Widget node must reference a registered dashboard widget",
      path: [...path, "widgetId"],
    });
  }
}

function addUniqueNodeIdIssue(
  root: LayoutNode,
  context: z.RefinementCtx,
): void {
  const ids = collectNodeIds(root);
  if (new Set(ids).size !== ids.length) {
    context.addIssue({
      code: "custom",
      message:
        "Layout node identifiers must be unique across the entire layout tree",
      path: ["root"],
    });
  }
}

export const LayoutDocumentSchema = LayoutDocumentBaseSchema.superRefine(
  (document, context) => {
    addUniqueNodeIdIssue(document.root, context);
    addTreeIssues(document.root, context);
  },
);

export type LayoutDocument = z.infer<typeof LayoutDocumentSchema>;

const BreakpointSchema = z
  .object({
    name: IdentifierSchema,
    minWidth: z.number().int().min(0).max(4096),
    columns: z.number().int().min(1).max(24),
  })
  .strict();
const DashboardWidgetSchema = z
  .object({
    id: IdentifierSchema,
    type: IdentifierSchema,
    title: LocalizedTextSchema,
    defaultVisible: z.boolean().default(true),
  })
  .strict();

const DashboardDefinitionBaseSchema = z
  .object({
    dashboardVersion: z.literal("1.0"),
    id: IdentifierSchema,
    breakpoints: z.array(BreakpointSchema).min(1).max(8),
    widgets: z.array(DashboardWidgetSchema).min(1).max(100),
    layout: LayoutNodeSchema,
  })
  .strict();

export const DashboardDefinitionSchema =
  DashboardDefinitionBaseSchema.superRefine((dashboard, context) => {
    const names = dashboard.breakpoints.map((breakpoint) => breakpoint.name);
    const widgetIds = dashboard.widgets.map((widget) => widget.id);
    if (new Set(names).size !== names.length) {
      context.addIssue({
        code: "custom",
        message: "Dashboard breakpoint names must be unique",
        path: ["breakpoints"],
      });
    }
    if (new Set(widgetIds).size !== widgetIds.length) {
      context.addIssue({
        code: "custom",
        message: "Dashboard widget identifiers must be unique",
        path: ["widgets"],
      });
    }
    for (let index = 1; index < dashboard.breakpoints.length; index += 1) {
      const current = dashboard.breakpoints[index];
      const previous = dashboard.breakpoints[index - 1];
      if (current && previous && current.minWidth <= previous.minWidth) {
        context.addIssue({
          code: "custom",
          message:
            "Dashboard breakpoints must be ordered by strictly increasing minWidth",
          path: ["breakpoints", index, "minWidth"],
        });
      }
    }
    const breakpointColumns = new Map(
      dashboard.breakpoints.map((breakpoint) => [
        breakpoint.name,
        breakpoint.columns,
      ]),
    );
    addUniqueNodeIdIssue(dashboard.layout, context);
    addTreeIssues(dashboard.layout, context, {
      breakpoints: breakpointColumns,
      widgetIds: new Set(widgetIds),
    });
  });

export type DashboardDefinition = z.infer<typeof DashboardDefinitionSchema>;

export const LayoutPreferencesSchema = z
  .object({
    preferenceVersion: z.literal("1.0"),
    tenantId: IdentifierSchema,
    userId: IdentifierSchema,
    layoutId: IdentifierSchema,
    widgetOrder: z.array(IdentifierSchema).max(100),
    hiddenWidgetIds: z.array(IdentifierSchema).max(100),
    updatedAt: z.string().datetime(),
  })
  .strict()
  .superRefine((preferences, context) => {
    if (
      new Set(preferences.widgetOrder).size !== preferences.widgetOrder.length
    ) {
      context.addIssue({
        code: "custom",
        message: "Widget order cannot contain duplicate identifiers",
        path: ["widgetOrder"],
      });
    }
    if (
      new Set(preferences.hiddenWidgetIds).size !==
      preferences.hiddenWidgetIds.length
    ) {
      context.addIssue({
        code: "custom",
        message: "Hidden widget identifiers cannot contain duplicates",
        path: ["hiddenWidgetIds"],
      });
    }
  });

export type LayoutPreferences = z.infer<typeof LayoutPreferencesSchema>;
export type LayoutPreferenceContext = Pick<
  LayoutPreferences,
  "tenantId" | "userId" | "layoutId"
>;

export interface LayoutPreferenceAdapter {
  get(key: string): Promise<unknown | null>;
  set(key: string, value: LayoutPreferences): Promise<void>;
}

export function parseLayoutDocument(input: unknown): LayoutDocument {
  return LayoutDocumentSchema.parse(input);
}

export function parseDashboardDefinition(input: unknown): DashboardDefinition {
  return DashboardDefinitionSchema.parse(input);
}

export function reorderWidgetIds(
  availableIds: string[],
  orderedIds: string[],
): string[] {
  const available = new Set(availableIds);
  const requested = new Set(orderedIds);
  if (
    available.size !== availableIds.length ||
    requested.size !== orderedIds.length ||
    available.size !== requested.size ||
    orderedIds.some((id) => !available.has(id))
  ) {
    throw new Error(
      "Widget order must be a complete permutation of the available widget IDs",
    );
  }
  return [...orderedIds];
}

function validatePreferences(
  input: unknown,
  expected: LayoutPreferenceContext,
  dashboard: DashboardDefinition,
): LayoutPreferences {
  const preferences = LayoutPreferencesSchema.parse(input);
  if (
    preferences.tenantId !== expected.tenantId ||
    preferences.userId !== expected.userId ||
    preferences.layoutId !== expected.layoutId ||
    preferences.layoutId !== dashboard.id
  ) {
    throw new Error(
      "Layout preferences do not match the requested tenant, user, or layout",
    );
  }
  const widgetIds = dashboard.widgets.map((widget) => widget.id);
  reorderWidgetIds(widgetIds, preferences.widgetOrder);
  if (preferences.hiddenWidgetIds.some((id) => !widgetIds.includes(id))) {
    throw new Error(
      "Hidden widgets must reference widgets declared by the dashboard",
    );
  }
  return preferences;
}

export async function loadLayoutPreferences(
  adapter: LayoutPreferenceAdapter,
  key: string,
  expected: LayoutPreferenceContext,
  dashboardInput: DashboardDefinition | unknown,
): Promise<LayoutPreferences | null> {
  const stored = await adapter.get(key);
  if (stored === null || stored === undefined) return null;
  const dashboard = DashboardDefinitionSchema.parse(dashboardInput);
  try {
    return validatePreferences(stored, expected, dashboard);
  } catch {
    return null;
  }
}

export async function saveLayoutPreferences(
  adapter: LayoutPreferenceAdapter,
  key: string,
  input: unknown,
  expected: LayoutPreferenceContext,
  dashboardInput: DashboardDefinition | unknown,
): Promise<void> {
  const dashboard = DashboardDefinitionSchema.parse(dashboardInput);
  const preferences = validatePreferences(input, expected, dashboard);
  await adapter.set(key, preferences);
}
