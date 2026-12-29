import type {
  JsonValue,
  UiAction,
  UiDocument,
  UiNode,
} from "@momken/sdui-core";

export interface EduErpFieldBinding {
  readonly field: string;
  readonly labelEn?: string;
  readonly labelAr?: string;
  readonly widget?:
    | "text"
    | "number"
    | "email"
    | "date"
    | "select"
    | "switch"
    | "textarea"
    | "badge"
    | "currency";
  readonly colSpan?: 1 | 2;
  readonly visibleWhen?: string;
  readonly readonlyWhen?: string;
  readonly requiredWhen?: string;
  readonly placeholderEn?: string;
  readonly placeholderAr?: string;
}

export interface EduErpActionBinding {
  readonly code: string;
  readonly labelEn: string;
  readonly labelAr: string;
  readonly kind:
    | "create"
    | "transition"
    | "export"
    | "print"
    | "open_drawer"
    | "navigate";
  readonly permission?: string;
  readonly transitionCode?: string;
  readonly targetRoute?: string;
  readonly visibleWhen?: string;
}

export type EduErpLayoutNode =
  | {
      readonly type: "metric_strip";
      readonly id: string;
      readonly metrics: readonly {
        readonly labelEn: string;
        readonly labelAr: string;
        readonly valueExpr: string;
        readonly tone?: string;
      }[];
    }
  | {
      readonly type: "data_table";
      readonly id: string;
      readonly columns: readonly {
        readonly field: string;
        readonly labelEn?: string;
        readonly labelAr?: string;
        readonly sortable?: boolean;
        readonly defaultHidden?: boolean;
      }[];
      readonly pageSize?: number;
      readonly enableExport?: boolean;
    }
  | {
      readonly type: "form_section";
      readonly id: string;
      readonly titleEn: string;
      readonly titleAr: string;
      readonly columns?: 1 | 2;
      readonly fields: readonly EduErpFieldBinding[];
    }
  | {
      readonly type: "kanban_board";
      readonly id: string;
      readonly groupField: string;
      readonly titleField: string;
      readonly subtitleField?: string;
      readonly columns: readonly {
        readonly value: string;
        readonly labelEn: string;
        readonly labelAr: string;
      }[];
    }
  | {
      readonly type: "detail_tabs";
      readonly id: string;
      readonly tabs: readonly {
        readonly id: string;
        readonly labelEn: string;
        readonly labelAr: string;
        readonly fields: readonly EduErpFieldBinding[];
      }[];
    };

export interface EduErpUiDocument {
  readonly id: string;
  readonly code: string;
  readonly tenantId: string;
  readonly moduleCode: string;
  readonly modelCode: string;
  readonly viewType:
    | "list"
    | "form"
    | "detail360"
    | "kanban"
    | "dashboard"
    | "wizard";
  readonly version: number;
  readonly status: "draft" | "in_review" | "published" | "archived";
  readonly titleEn: string;
  readonly titleAr: string;
  readonly layout: {
    readonly frame: "fluid" | "editorial" | "dense-grid";
    readonly columns?: 1 | 2 | 3;
  };
  readonly dataSource: {
    readonly endpoint: string;
    readonly baseDomain?: unknown;
  };
  readonly actions: readonly EduErpActionBinding[];
  readonly nodes: readonly EduErpLayoutNode[];
}

export interface EduErpAdapterContext {
  /** Locale and direction are selected by the authenticated host request. */
  readonly locale: "ar" | "en";
  readonly direction: "rtl" | "ltr";
  /**
   * A host-owned logical source identifier; the document endpoint is discarded.
   */
  readonly dataSourceId: string;
  /** Unsupported or unsafe expressions must return undefined. */
  readonly translateCondition?: (expression: string) => JsonValue | undefined;
  /**
   * Metric expressions must be translated by a trusted host; never eval
   * document strings.
   */
  readonly translateMetricExpression?: (
    expression: string,
  ) => JsonValue | undefined;
}

const IDENTIFIER = /^[A-Za-z][A-Za-z0-9_.:-]{0,95}$/;

function translateCondition(
  expression: string | undefined,
  field: string,
  context: EduErpAdapterContext,
): JsonValue | undefined {
  if (expression === undefined) return undefined;

  const translated = context.translateCondition?.(expression);
  if (translated === undefined) {
    throw new TypeError(`Unsupported Edu-ERP condition for field "${field}".`);
  }

  return translated;
}

function fieldNode(
  binding: EduErpFieldBinding,
  index: number,
  context: EduErpAdapterContext,
): UiNode {
  const widget = binding.widget ?? "text";
  const component =
    widget === "number" || widget === "currency"
      ? "NumberField"
      : widget === "date"
        ? "DateField"
        : widget === "select"
          ? "SelectField"
          : widget === "switch"
            ? "Switch"
            : widget === "textarea"
              ? "TextArea"
              : widget === "badge"
                ? "Badge"
                : "TextField";

  const props: Record<string, JsonValue> = {
    name: binding.field,
    label:
      context.locale === "ar"
        ? (binding.labelAr ?? binding.labelEn ?? binding.field)
        : (binding.labelEn ?? binding.labelAr ?? binding.field),
    ...(binding.colSpan === undefined ? {} : { colSpan: binding.colSpan }),
    ...(binding.placeholderEn === undefined &&
    binding.placeholderAr === undefined
      ? {}
      : {
          placeholder:
            context.locale === "ar"
              ? (binding.placeholderAr ?? binding.placeholderEn ?? "")
              : (binding.placeholderEn ?? binding.placeholderAr ?? ""),
        }),
  };

  const visibleWhen = translateCondition(
    binding.visibleWhen,
    binding.field,
    context,
  );
  const readonlyWhen = translateCondition(
    binding.readonlyWhen,
    binding.field,
    context,
  );
  const requiredWhen = translateCondition(
    binding.requiredWhen,
    binding.field,
    context,
  );

  if (visibleWhen !== undefined) props["visibleWhen"] = visibleWhen;
  if (readonlyWhen !== undefined) props["readonlyWhen"] = readonlyWhen;
  if (requiredWhen !== undefined) props["requiredWhen"] = requiredWhen;

  return {
    id: `field-${index}-${binding.field}`,
    component,
    props,
  };
}

function actionType(kind: EduErpActionBinding["kind"]): UiAction["type"] {
  if (kind === "create" || kind === "transition") return "submit";
  if (kind === "navigate") return "navigate";
  return "invoke";
}

function actionNode(
  action: EduErpActionBinding,
  locale: "ar" | "en",
): UiAction {
  if (action.visibleWhen !== undefined) {
    throw new TypeError(
      `Conditional action visibility is not supported for "${action.code}".`,
    );
  }

  return {
    id: action.code,
    type: actionType(action.kind),
    label: locale === "ar" ? action.labelAr : action.labelEn,
    target: action.code,
  };
}

function layoutNode(
  node: EduErpLayoutNode,
  context: EduErpAdapterContext,
): UiNode {
  switch (node.type) {
    case "metric_strip":
      return {
        id: node.id,
        component: "MetricStrip",
        props: {
          metrics: node.metrics.map((metric) => {
            const value = context.translateMetricExpression?.(metric.valueExpr);
            if (value === undefined) {
              throw new TypeError(
                `Unsupported Edu-ERP metric expression for "${metric.labelEn}".`,
              );
            }
            return {
              label: context.locale === "ar" ? metric.labelAr : metric.labelEn,
              value,
              tone: metric.tone ?? "default",
            };
          }),
        },
      };
    case "data_table":
      return {
        id: node.id,
        component: "DataGrid",
        props: {
          dataSourceId: context.dataSourceId,
          pageSize: node.pageSize ?? 10,
          enableExport: node.enableExport ?? false,
          columns: node.columns.map((column) => ({
            field: column.field,
            label:
              context.locale === "ar"
                ? (column.labelAr ?? column.labelEn ?? column.field)
                : (column.labelEn ?? column.labelAr ?? column.field),
            sortable: column.sortable !== false,
            hidden: column.defaultHidden ?? false,
          })),
        },
      };
    case "form_section":
      return {
        id: node.id,
        component: "FormSection",
        props: {
          title: context.locale === "ar" ? node.titleAr : node.titleEn,
          columns: node.columns ?? 2,
        },
        children: node.fields.map((field, index) =>
          fieldNode(field, index, context),
        ),
      };
    case "detail_tabs":
      return {
        id: node.id,
        component: "Tabs",
        props: { defaultValue: node.tabs[0]?.id ?? "" },
        children: [
          {
            id: `${node.id}-list`,
            component: "TabsList",
            children: node.tabs.map((tab, index) => ({
              id: `${node.id}-trigger-${index}`,
              component: "TabsTrigger",
              props: {
                value: tab.id,
                label: context.locale === "ar" ? tab.labelAr : tab.labelEn,
              },
            })),
          },
          ...node.tabs.map((tab, index) => ({
            id: `${node.id}-content-${index}`,
            component: "TabsContent",
            props: { value: tab.id },
            children: tab.fields.map((field, fieldIndex) =>
              fieldNode(field, fieldIndex, context),
            ),
          })),
        ],
      };
    case "kanban_board":
      throw new TypeError(
        "Edu-ERP kanban_board conversion is not supported by protocol v1.0 adapter.",
      );
  }
}

export function convertEduErpDocument(
  source: EduErpUiDocument,
  context: EduErpAdapterContext,
): UiDocument {
  if (source.status !== "published") {
    throw new TypeError("Only published Edu-ERP documents can be converted.");
  }
  if (
    source.id.length === 0 ||
    source.id.length > 128 ||
    source.tenantId.length === 0 ||
    source.tenantId.length > 128 ||
    !IDENTIFIER.test(source.code)
  ) {
    throw new TypeError("Edu-ERP document identity is invalid.");
  }
  if (!IDENTIFIER.test(context.dataSourceId)) {
    throw new TypeError("Host data source identifier is invalid.");
  }

  const actions = source.actions.map((action) =>
    actionNode(action, context.locale),
  );
  const root: UiNode = {
    id: "edu-erp-root",
    component: "Page",
    props: {
      title: context.locale === "ar" ? source.titleAr : source.titleEn,
      frame: source.layout.frame,
      columns: source.layout.columns ?? 1,
      tenantScope: source.tenantId,
      documentVersion: source.version,
      moduleCode: source.moduleCode,
      modelCode: source.modelCode,
    },
    children: source.nodes.map((node) => layoutNode(node, context)),
    ...(actions.length > 0 ? { actions } : {}),
  };

  return {
    protocolVersion: "1.0",
    id: source.code,
    locale: context.locale,
    direction: context.direction,
    theme: {
      mode: "system",
      density: source.layout.frame === "dense-grid" ? "compact" : "comfortable",
    },
    root,
  };
}
