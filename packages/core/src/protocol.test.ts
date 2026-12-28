import { describe, expect, it } from "vitest";
import { parseUiDocument } from "./protocol.js";

const validDocument = {
  protocolVersion: "1.0",
  id: "student-profile",
  locale: "ar",
  direction: "rtl",
  root: {
    id: "root",
    component: "Page",
    children: [
      {
        id: "title",
        component: "Heading",
        props: { text: "Student profile", count: 3, visible: true },
      },
    ],
  },
};

describe("parseUiDocument", () => {
  it("accepts a valid declarative document and applies safe defaults", () => {
    const result = parseUiDocument(validDocument);

    expect(result.protocolVersion).toBe("1.0");
    expect(result.direction).toBe("rtl");
    expect(result.theme.mode).toBe("system");
    expect(result.theme.density).toBe("comfortable");
  });

  it("rejects unsupported protocol versions", () => {
    expect(() =>
      parseUiDocument({ ...validDocument, protocolVersion: "2.0" }),
    ).toThrow();
  });

  it("rejects nodes without a component identifier", () => {
    expect(() =>
      parseUiDocument({
        ...validDocument,
        root: { id: "root", component: "" },
      }),
    ).toThrow();
  });

  it("accepts declarative action identifiers", () => {
    const result = parseUiDocument({
      ...validDocument,
      root: {
        id: "root",
        component: "Form",
        actions: [{ id: "save", type: "submit", target: "student.save" }],
      },
    });

    expect(result.root.actions?.[0]?.id).toBe("save");
  });

  it("rejects executable values inside component props", () => {
    expect(() =>
      parseUiDocument({
        ...validDocument,
        root: {
          id: "root",
          component: "Unsafe",
          props: { onClick: () => globalThis },
        },
      }),
    ).toThrow();
  });

  it("rejects non-finite numeric values", () => {
    expect(() =>
      parseUiDocument({
        ...validDocument,
        root: {
          id: "root",
          component: "Metric",
          props: { value: Number.POSITIVE_INFINITY },
        },
      }),
    ).toThrow();
  });
});
