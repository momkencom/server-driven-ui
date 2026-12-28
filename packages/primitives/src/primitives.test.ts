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

  it("defaults buttons to type button to prevent accidental form submission", () => {
    const result = primitives().Button({ children: "Cancel" }) as ElementNode;
    expect(result.props?.type).toBe("button");
  });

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
});
