import type {
  ComponentRegistry,
  JsonValue,
  UiAction,
  UiDocument,
  UiNode,
} from "@momken/sdui-core";
import type { ActionDispatchContext } from "./action-dispatcher.js";

export interface ReactElementFactory<TComponent, TElement> {
  readonly Fragment: TComponent;
  createElement(
    type: TComponent,
    props: Record<string, unknown> | null,
    ...children: TElement[]
  ): TElement;
}

export interface UnknownComponentContext<TElement> {
  readonly componentId: string;
  readonly nodeId: string;
  readonly children: readonly TElement[];
}

export interface ReactRendererOptions<TElement> {
  /** Render an application-owned fallback for unknown server component IDs. */
  renderUnknownComponent?: (
    context: UnknownComponentContext<TElement>,
  ) => TElement;
  /** Receive the already validated document context before rendering. */
  onDocument?: (document: UiDocument) => void;
  /** Application-owned allow-listed dispatcher for node-declared actions. */
  onAction?: (
    action: UiAction,
    context: ActionDispatchContext,
  ) => void | Promise<void>;
}

const RESERVED_REACT_PROPS = new Set([
  "__proto__",
  "prototype",
  "constructor",
  "children",
  "key",
  "ref",
  "dangerouslySetInnerHTML",
  "suppressContentEditableWarning",
  "suppressHydrationWarning",
  "actions",
  "dispatchAction",
]);

function isBlockedProp(name: string): boolean {
  return RESERVED_REACT_PROPS.has(name) || /^on/i.test(name);
}

/**
 * Copy JSON props into a fresh object and exclude React control/event props.
 * The server may provide data props, never event handlers or element internals.
 */
function sanitizeProps(
  props: Readonly<Record<string, JsonValue>> | undefined,
): Record<string, unknown> {
  const safe: Record<string, unknown> = Object.create(null) as Record<
    string,
    unknown
  >;

  if (!props) return safe;

  for (const [name, value] of Object.entries(props)) {
    if (!isBlockedProp(name)) safe[name] = value;
  }

  return safe;
}

/**
 * Build a React-compatible renderer without coupling Core to React or bundling
 * a React version. Pass the React namespace (or a typed adapter) from the app.
 */
export function createReactRenderer<TComponent, TElement>(
  react: ReactElementFactory<TComponent, TElement>,
  registry: ComponentRegistry<TComponent>,
  options: ReactRendererOptions<TElement> = {},
): (document: UiDocument) => TElement {
  const renderNode = (node: UiNode, document: UiDocument): TElement => {
    const children = (node.children ?? []).map((child) =>
      renderNode(child, document),
    );
    const component = registry.resolve(node.component);

    if (component === undefined) {
      if (options.renderUnknownComponent) {
        return options.renderUnknownComponent({
          componentId: node.component,
          nodeId: node.id,
          children,
        });
      }

      return react.createElement(react.Fragment, { key: node.id }, ...children);
    }

    const props: Record<string, unknown> = {
      ...sanitizeProps(node.props),
      key: node.id,
    };
    const actions = node.actions ?? [];

    if (actions.length > 0) {
      props["actions"] = actions;

      if (options.onAction) {
        props["dispatchAction"] = async (actionId: string): Promise<void> => {
          const matches = actions.filter((action) => action.id === actionId);

          if (matches.length !== 1) {
            throw new Error("Unknown action ID or ambiguous action ID.");
          }

          await options.onAction?.(matches[0] as UiAction, {
            documentId: document.id,
            nodeId: node.id,
            locale: document.locale,
          });
        };
      }
    }

    return react.createElement(component, props, ...children);
  };

  return (document: UiDocument): TElement => {
    options.onDocument?.(document);
    return renderNode(document.root, document);
  };
}
