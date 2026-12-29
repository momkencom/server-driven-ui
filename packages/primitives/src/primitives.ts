export interface ReactElementFactory<TComponent, TElement> {
  createElement(
    type: TComponent,
    props: Record<string, unknown> | null,
    ...children: unknown[]
  ): TElement;
}

export type AccessiblePrimitiveProps = Record<string, unknown> & {
  readonly children?: unknown;
  readonly className?: string;
};

export type PrimitiveComponent<TElement> = (
  props: AccessiblePrimitiveProps,
) => TElement;

export interface AccessiblePrimitiveSet<TElement> {
  readonly Button: PrimitiveComponent<TElement>;
  readonly TextField: PrimitiveComponent<TElement>;
  readonly FieldLabel: PrimitiveComponent<TElement>;
  readonly Checkbox: PrimitiveComponent<TElement>;
  readonly Switch: PrimitiveComponent<TElement>;
  readonly Dialog: PrimitiveComponent<TElement>;
  readonly DialogTrigger: PrimitiveComponent<TElement>;
  readonly DialogPortal: PrimitiveComponent<TElement>;
  readonly DialogOverlay: PrimitiveComponent<TElement>;
  readonly DialogContent: PrimitiveComponent<TElement>;
  readonly DialogTitle: PrimitiveComponent<TElement>;
  readonly DialogDescription: PrimitiveComponent<TElement>;
  readonly DialogClose: PrimitiveComponent<TElement>;
  readonly Select: PrimitiveComponent<TElement>;
  readonly SelectTrigger: PrimitiveComponent<TElement>;
  readonly SelectValue: PrimitiveComponent<TElement>;
  readonly SelectContent: PrimitiveComponent<TElement>;
  readonly SelectItem: PrimitiveComponent<TElement>;
  readonly DropdownMenu: PrimitiveComponent<TElement>;
  readonly DropdownMenuTrigger: PrimitiveComponent<TElement>;
  readonly DropdownMenuContent: PrimitiveComponent<TElement>;
  readonly DropdownMenuItem: PrimitiveComponent<TElement>;
  readonly DropdownMenuSeparator: PrimitiveComponent<TElement>;
  readonly Tabs: PrimitiveComponent<TElement>;
  readonly TabsList: PrimitiveComponent<TElement>;
  readonly TabsTrigger: PrimitiveComponent<TElement>;
  readonly TabsContent: PrimitiveComponent<TElement>;
}

const RADIX_PARTS = [
  "Label.Root",
  "Checkbox.Root",
  "Switch.Root",
  "Dialog.Root",
  "Dialog.Trigger",
  "Dialog.Portal",
  "Dialog.Overlay",
  "Dialog.Content",
  "Dialog.Title",
  "Dialog.Description",
  "Dialog.Close",
  "Select.Root",
  "Select.Trigger",
  "Select.Value",
  "Select.Content",
  "Select.Item",
  "DropdownMenu.Root",
  "DropdownMenu.Trigger",
  "DropdownMenu.Content",
  "DropdownMenu.Item",
  "DropdownMenu.Separator",
  "Tabs.Root",
  "Tabs.List",
  "Tabs.Trigger",
  "Tabs.Content",
] as const;

function childrenOf(children: unknown): unknown[] {
  if (
    children === undefined ||
    children === null ||
    typeof children === "boolean"
  ) {
    return [];
  }

  const flattened = Array.isArray(children)
    ? children.flat(Infinity)
    : [children];
  return flattened.filter(
    (child) =>
      child !== undefined && child !== null && typeof child !== "boolean",
  );
}

/**
 * Build a small accessible component catalog around host-provided React and
 * Radix UI primitives. The package intentionally has no React/Radix dependency:
 * applications pass the exact versions they already use.
 */
export function createAccessiblePrimitives<TComponent, TElement>(
  react: ReactElementFactory<TComponent, TElement>,
  radix: Readonly<Record<string, TComponent>>,
): AccessiblePrimitiveSet<TElement> {
  for (const name of RADIX_PARTS) {
    if (radix[name] === undefined) {
      throw new Error(`Missing required Radix primitive: ${name}`);
    }
  }

  const element = (
    type: TComponent | string,
    props: AccessiblePrimitiveProps,
    marker: string,
    extraClass?: string,
  ): TElement => {
    const { children, className, ...rest } = props;
    const safeProps: Record<string, unknown> = {
      ...rest,
      "data-sdui-primitive": marker,
    };
    const classes = [extraClass, className].filter(Boolean).join(" ");
    if (classes) safeProps["className"] = classes;
    return react.createElement(
      type as TComponent,
      safeProps,
      ...childrenOf(children),
    );
  };

  const radixPart = (
    name: (typeof RADIX_PARTS)[number],
    marker: string,
    className?: string,
  ): PrimitiveComponent<TElement> => {
    const component = radix[name];
    if (component === undefined) {
      throw new Error(`Missing required Radix primitive: ${name}`);
    }
    return (props) => element(component, props, marker, className);
  };

  const Button: PrimitiveComponent<TElement> = (props) => {
    const { variant = "primary", size = "md", ...rest } = props;
    return element(
      "button",
      {
        type: "button",
        ...rest,
        "data-variant": variant,
        "data-size": size,
      },
      "button",
      "sdui-button",
    );
  };

  const TextField: PrimitiveComponent<TElement> = (props) =>
    element("input", props, "text-field", "sdui-text-field");

  return {
    Button,
    TextField,
    FieldLabel: radixPart("Label.Root", "field-label", "sdui-field-label"),
    Checkbox: radixPart("Checkbox.Root", "checkbox", "sdui-checkbox"),
    Switch: radixPart("Switch.Root", "switch", "sdui-switch"),
    Dialog: radixPart("Dialog.Root", "dialog"),
    DialogTrigger: radixPart("Dialog.Trigger", "dialog-trigger"),
    DialogPortal: radixPart("Dialog.Portal", "dialog-portal"),
    DialogOverlay: radixPart(
      "Dialog.Overlay",
      "dialog-overlay",
      "sdui-dialog-overlay",
    ),
    DialogContent: radixPart(
      "Dialog.Content",
      "dialog-content",
      "sdui-dialog-content",
    ),
    DialogTitle: radixPart("Dialog.Title", "dialog-title", "sdui-dialog-title"),
    DialogDescription: radixPart(
      "Dialog.Description",
      "dialog-description",
      "sdui-dialog-description",
    ),
    DialogClose: radixPart("Dialog.Close", "dialog-close"),
    Select: radixPart("Select.Root", "select"),
    SelectTrigger: radixPart(
      "Select.Trigger",
      "select-trigger",
      "sdui-select-trigger",
    ),
    SelectValue: radixPart("Select.Value", "select-value"),
    SelectContent: radixPart(
      "Select.Content",
      "select-content",
      "sdui-select-content",
    ),
    SelectItem: radixPart("Select.Item", "select-item", "sdui-select-item"),
    DropdownMenu: radixPart("DropdownMenu.Root", "dropdown-menu"),
    DropdownMenuTrigger: radixPart(
      "DropdownMenu.Trigger",
      "dropdown-menu-trigger",
    ),
    DropdownMenuContent: radixPart(
      "DropdownMenu.Content",
      "dropdown-menu-content",
      "sdui-dropdown-content",
    ),
    DropdownMenuItem: radixPart(
      "DropdownMenu.Item",
      "dropdown-menu-item",
      "sdui-dropdown-item",
    ),
    DropdownMenuSeparator: radixPart(
      "DropdownMenu.Separator",
      "dropdown-menu-separator",
      "sdui-dropdown-separator",
    ),
    Tabs: radixPart("Tabs.Root", "tabs"),
    TabsList: radixPart("Tabs.List", "tabs-list", "sdui-tabs-list"),
    TabsTrigger: radixPart("Tabs.Trigger", "tabs-trigger", "sdui-tabs-trigger"),
    TabsContent: radixPart("Tabs.Content", "tabs-content", "sdui-tabs-content"),
  };
}
