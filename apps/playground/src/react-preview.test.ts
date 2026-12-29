import * as React from "react";
import { describe, expect, it } from "vitest";
import type { UiDocument, UiNode } from "@momken/sdui-core";
import { createTrustedPreviewElement } from "./react-preview.js";

function makeDocument(root: UiNode): UiDocument {
  return {
    protocolVersion: "1.0",
    id: "preview-test",
    locale: "ar",
    direction: "rtl",
    theme: { mode: "light", density: "comfortable" },
    root,
  };
}

describe("trusted React preview", () => {
  it("renders validated document metadata through a React element tree", () => {
    const element = createTrustedPreviewElement(
      makeDocument({
        id: "page",
        component: "Page",
        props: { title: "لوحة التحكم" },
      }),
      "rtl",
      "ar",
    ) as React.ReactElement<Record<string, unknown>>;

    expect(React.isValidElement(element)).toBe(true);
    expect(element.props).toMatchObject({
      dir: "rtl",
      lang: "ar",
      className: "preview-document",
    });
    expect(React.isValidElement(element.props["children"])).toBe(true);
  });

  it("does not resolve server-invented component implementations", () => {
    const element = createTrustedPreviewElement(
      makeDocument({
        id: "injected",
        component: "ServerProvidedComponent",
        props: {
          dangerouslySetInnerHTML: { __html: "<script>alert(1)</script>" },
          onClick: "execute",
        },
      }),
      "ltr",
      "en",
    ) as React.ReactElement<Record<string, unknown>>;

    const fallback = element.props["children"] as React.ReactElement<
      Record<string, unknown>
    >;
    expect(React.isValidElement(fallback)).toBe(true);
    expect(fallback.type).toBe("div");
    expect(fallback.props).toMatchObject({
      className: "unknown-component",
      "data-component": "ServerProvidedComponent",
    });
    expect(fallback.props["dangerouslySetInnerHTML"]).toBeUndefined();
  });

  it("keeps action descriptors inert in the preview", () => {
    const element = createTrustedPreviewElement(
      makeDocument({
        id: "button",
        component: "Button",
        props: { label: "Save" },
        actions: [{ id: "save", type: "submit", target: "profile.save" }],
      }),
      "ltr",
      "en",
    ) as React.ReactElement<Record<string, unknown>>;

    const buttonElement = element.props["children"] as React.ReactElement<
      Record<string, unknown>
    >;
    expect(React.isValidElement(buttonElement)).toBe(true);
    expect(typeof buttonElement.type).toBe("function");
    expect(buttonElement.props["actions"]).toHaveLength(1);
    expect(buttonElement.props["dispatchAction"]).toBeUndefined();
  });
});
