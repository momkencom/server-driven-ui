import { describe, expect, it } from "vitest";
import { createAccessiblePrimitives } from "./primitives.js";

type ElementNode = {
  type: unknown;
  props: Record<string, unknown> | null;
  children: unknown[];
};

const ReactAdapter = {
  Fragment: Symbol.for("react.fragment"),
  createElement: (
    type: unknown,
    props: Record<string, unknown> | null,
    ...children: unknown[]
  ): ElementNode => ({ type, props, children }),
};

const Radix = Object.fromEntries(
  [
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
  ].map((name) => [name, Symbol.for(name)]),
) as Record<string, unknown>;

describe("createAccessiblePrimitives", () => {
  const primitives = () => createAccessiblePrimitives(ReactAdapter, Radix);

  it("renders a semantic button with a consistent variant and size", () => {
    const result = primitives().Button({
      variant: "primary",
      size: "lg",
      type: "submit",
      children: "Save",
    }) as ElementNode;

    expect(result.type).toBe("button");
    expect(result.props).toMatchObject({
      type: "submit",
      "data-sdui-primitive": "button",
      "data-variant": "primary",
      "data-size": "lg",
    });
    expect(result.children).toEqual(["Save"]);
  });

  it(
    "defaults buttons to type button to prevent accidental form submission",
    () => {
      const result = primitives().Button({
        children: "Cancel",
      }) as ElementNode;
      expect(result.props?.type).toBe("button");
    },
  );

  it("renders a labeled text field with native input semantics", () => {
    const result = primitives().TextField({
      id: "student-name",
      name: "name",
      required: true,
      disabled: true,
      "aria-describedby": "student-name-help",
    }) as ElementNode;

    expect(result.type).toBe("input");
    expect(result.props).toMatchObject({
      id: "student-name",
      name: "name",
      required: true,
      disabled: true,
      "aria-describedby": "student-name-help",
      "data-sdui-primitive": "text-field",
    });
  });

  it("uses Radix Label.Root for accessible field labels", () => {
    const result = primitives().FieldLabel({
      htmlFor: "student-name",
      children: "Student name",
    }) as ElementNode;

    expect(result.type).toBe(Radix["Label.Root"]);
    expect(result.props?.htmlFor).toBe("student-name");
  });

  it("uses Radix Checkbox.Root and preserves controlled state", () => {
    const result = primitives().Checkbox({
      checked: true,
      disabled: true,
      name: "active",
    }) as ElementNode;

    expect(result.type).toBe(Radix["Checkbox.Root"]);
    expect(result.props).toMatchObject({
      checked: true,
      disabled: true,
      name: "active",
      "data-sdui-primitive": "checkbox",
    });
  });

  it("uses Radix Switch.Root with an accessible label relationship", () => {
    const result = primitives().Switch({
      checked: false,
      id: "notifications",
      "aria-labelledby": "notifications-label",
    }) as ElementNode;

    expect(result.type).toBe(Radix["Switch.Root"]);
    expect(result.props).toMatchObject({
      checked: false,
      id: "notifications",
      "aria-labelledby": "notifications-label",
    });
  });

  it("exposes composable Dialog parts backed by Radix primitives", () => {
    const result = primitives().DialogContent({
      "aria-describedby": "dialog-description",
      children: "Content",
    }) as ElementNode;

    expect(result.type).toBe(Radix["Dialog.Content"]);
    expect(result.props?.["aria-describedby"]).toBe("dialog-description");
  });

  it("exposes Select and DropdownMenu parts backed by Radix primitives", () => {
    const result = primitives().SelectItem({
      value: "active",
      children: "Active",
    }) as ElementNode;

    expect(result.type).toBe(Radix["Select.Item"]);
    expect(result.props?.value).toBe("active");

    const menuItem = primitives().DropdownMenuItem({
      disabled: true,
      children: "Delete",
    }) as ElementNode;

    expect(menuItem.type).toBe(Radix["DropdownMenu.Item"]);
    expect(menuItem.props?.disabled).toBe(true);
  });

  it("rejects missing Radix primitives at construction time", () => {
    expect(() => createAccessiblePrimitives(ReactAdapter, {})).toThrow(
      "Missing required Radix primitive: Label.Root",
    );
  });

  it(
    "exposes every Dialog, Select, DropdownMenu, and Tabs part from the host adapter",
    () => {
      const catalog = primitives();
      const bindings = [
        ["Dialog", "Dialog.Root", catalog.Dialog],
        ["DialogTrigger", "Dialog.Trigger", catalog.DialogTrigger],
        ["DialogPortal", "Dialog.Portal", catalog.DialogPortal],
        ["DialogOverlay", "Dialog.Overlay", catalog.DialogOverlay],
        ["DialogContent", "Dialog.Content", catalog.DialogContent],
        ["DialogTitle", "Dialog.Title", catalog.DialogTitle],
        [
          "DialogDescription",
          "Dialog.Description",
          catalog.DialogDescription,
        ],
        ["DialogClose", "Dialog.Close", catalog.DialogClose],
        ["Select", "Select.Root", catalog.Select],
        ["SelectTrigger", "Select.Trigger", catalog.SelectTrigger],
        ["SelectValue", "Select.Value", catalog.SelectValue],
        ["SelectContent", "Select.Content", catalog.SelectContent],
        ["SelectItem", "Select.Item", catalog.SelectItem],
        ["DropdownMenu", "DropdownMenu.Root", catalog.DropdownMenu],
        [
          "DropdownMenuTrigger",
          "DropdownMenu.Trigger",
          catalog.DropdownMenuTrigger,
        ],
        [
          "DropdownMenuContent",
          "DropdownMenu.Content",
          catalog.DropdownMenuContent,
        ],
        ["DropdownMenuItem", "DropdownMenu.Item", catalog.DropdownMenuItem],
        [
          "DropdownMenuSeparator",
          "DropdownMenu.Separator",
          catalog.DropdownMenuSeparator,
        ],
        ["Tabs", "Tabs.Root", catalog.Tabs],
        ["TabsList", "Tabs.List", catalog.TabsList],
        ["TabsTrigger", "Tabs.Trigger", catalog.TabsTrigger],
        ["TabsContent", "Tabs.Content", catalog.TabsContent],
      ] as const;

      for (const [name, source, component] of bindings) {
        const rendered = component({ children: name }) as ElementNode;
        expect(rendered.type, name).toBe(Radix[source]);
        expect(rendered.props?.["data-sdui-primitive"], name).toBeDefined();
        expect(rendered.children, name).toEqual([name]);
      }
    },
  );

  it("flattens nested children while preserving explicit class names", () => {
    const result = primitives().DialogContent({
      className: "custom-content",
      children: ["First", ["Second", null, false, ["Third"]]],
    }) as ElementNode;

    expect(result.props?.className).toContain("sdui-dialog-content");
    expect(result.props?.className).toContain("custom-content");
    expect(result.children).toEqual(["First", "Second", "Third"]);
  });

  it("preserves ARIA and data attributes on composite primitives", () => {
    const result = primitives().TabsTrigger({
      value: "overview",
      "aria-label": "Overview tab",
      "data-testid": "overview-trigger",
      children: "Overview",
    }) as ElementNode;

    expect(result.props).toMatchObject({
      value: "overview",
      "aria-label": "Overview tab",
      "data-testid": "overview-trigger",
      "data-sdui-primitive": "tabs-trigger",
    });
  });
});
