import type {
  ComponentRegistry,
  JsonValue,
  UiDocument,
  UiNode,
} from "@momken/sdui-core";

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
  const renderNode = (node: UiNode): TElement => {
    const children = (node.children ?? []).map(renderNode);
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

    return react.createElement(
      component,
      { ...sanitizeProps(node.props), key: node.id },
      ...children,
    );
  };

  return (document: UiDocument): TElement => {
    options.onDocument?.(document);
    return renderNode(document.root);
  };
}
