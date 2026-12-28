import { describe, expect, it, vi } from "vitest";
import type { UiDocument, UiNode } from "@momken/sdui-core";
import { createComponentRegistry } from "@momken/sdui-core";
import { createReactRenderer } from "./react-runtime.js";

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

const document = (root: UiNode): UiDocument => ({
  protocolVersion: "1.0",
  id: "test-document",
  locale: "en",
  direction: "ltr",
  theme: { mode: "light", density: "comfortable" },
  root,
});

describe("createReactRenderer", () => {
  it(
    "renders registered components recursively with declarative children",
    () => {
    const Page = Symbol("Page");
    const Heading = Symbol("Heading");
    const registry = createComponentRegistry({ Page, Heading });
    const render = createReactRenderer(ReactAdapter, registry);

    const result = render(
      document({
        id: "page",
        component: "Page",
        props: { title: "Profile" },
        children: [
          { id: "heading", component: "Heading", props: { text: "Student" } },
        ],
      }),
    ) as ElementNode;

    expect(result.type).toBe(Page);
    expect(result.props).toEqual({ title: "Profile", key: "page" });
    expect(result.children[0]).toMatchObject({
      type: Heading,
      props: { text: "Student", key: "heading" },
    });
  });

  it(
    "uses the safe fallback for unknown components and keeps rendering children",
    () => {
    const Page = Symbol("Page");
    const fallback = vi.fn(
      (context: {
        componentId: string;
        nodeId: string;
        children: readonly ElementNode[];
      }) =>
        ReactAdapter.createElement("unknown", {
          componentId: context.componentId,
          nodeId: context.nodeId,
        }),
    );
    const render = createReactRenderer(
      ReactAdapter,
      createComponentRegistry({ Page }),
      { renderUnknownComponent: fallback },
    );

    const result = render(
      document({
        id: "page",
        component: "Page",
        children: [{ id: "missing", component: "NotRegistered" }],
      }),
    ) as ElementNode;

    expect(fallback).toHaveBeenCalledWith(
      expect.objectContaining({
        componentId: "NotRegistered",
        nodeId: "missing",
        children: [],
      }),
    );
    expect(result.children[0]).toMatchObject({
      type: "unknown",
      props: { componentId: "NotRegistered", nodeId: "missing" },
    });
  });

  it(
    "does not forward event handlers or React-reserved props from server data",
    () => {
    const Button = Symbol("Button");
    const registry = createComponentRegistry({ Button });
    const render = createReactRenderer(ReactAdapter, registry);

    const result = render(
      document({
        id: "button",
        component: "Button",
        props: {
          label: "Save",
          onClick: "invoke",
          onclick: "invoke",
          key: "server-key",
          ref: "server-ref",
          dangerouslySetInnerHTML: { __html: "<script/>" },
          children: "forged child",
        },
      }),
    ) as ElementNode;

    expect(result.props).toEqual({ label: "Save", key: "button" });
    expect(result.children).toEqual([]);
  });

  it("exposes document direction and locale through renderer context", () => {
    const Page = Symbol("Page");
    const onDocument = vi.fn();
    const render = createReactRenderer(
      ReactAdapter,
      createComponentRegistry({ Page }),
      { onDocument },
    );

    render(document({ id: "root", component: "Page" }));

    expect(onDocument).toHaveBeenCalledWith(
      expect.objectContaining({ direction: "ltr", locale: "en" }),
    );
  });
  it(
    "binds node actions only to the application-owned dispatcher",
    async () => {
    const Page = Symbol("Page");
    const onAction = vi.fn();
    const action = {
      id: "save",
      type: "submit" as const,
      target: "student.save",
      payload: { source: "profile" },
    };
    const render = createReactRenderer(
      ReactAdapter,
      createComponentRegistry({ Page }),
      { onAction },
    );

    const result = render(
      document({
        id: "page",
        component: "Page",
        props: { actions: ["forged"], dispatchAction: "forged" },
        actions: [action],
      }),
    ) as ElementNode;
    const dispatchAction = result.props?.dispatchAction as (
      actionId: string,
    ) => Promise<void>;

    expect(result.props?.actions).toEqual([action]);
    expect(typeof dispatchAction).toBe("function");

    await dispatchAction("save");

    expect(onAction).toHaveBeenCalledWith(action, {
      documentId: "test-document",
      nodeId: "page",
      locale: "en",
    });
    await expect(dispatchAction("unlisted")).rejects.toThrow(
      "Unknown action ID",
    );
  });

});
