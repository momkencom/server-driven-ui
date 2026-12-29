import { describe, expect, it } from "vitest";
import dashboard from "../../../examples/documents/dashboard.json";
import componentCatalog from "../../../examples/documents/component-catalog.json";
import employeeForm from "../../../examples/documents/employee-form.json";
import {
  MAX_DOCUMENT_BYTES,
  MAX_DOCUMENT_DEPTH,
  MAX_DOCUMENT_NODES,
  validateDocumentText,
} from "./document.js";

describe("validateDocumentText", () => {
  it("accepts maintained protocol v1.0 fixtures", () => {
    expect(validateDocumentText(JSON.stringify(employeeForm)).ok).toBe(true);
    expect(validateDocumentText(JSON.stringify(dashboard)).ok).toBe(true);
    expect(
      validateDocumentText(JSON.stringify(componentCatalog)).ok,
    ).toBe(true);
  });

  it("accepts the composite primitive catalog fixture", () => {
    const result = validateDocumentText(JSON.stringify(componentCatalog));
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.document.id).toBe("catalog.primitives");
  });

  it("rejects malformed JSON", () => {
    const result = validateDocumentText("{");
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain("JSON");
  });

  it("rejects unsupported protocol versions", () => {
    const result = validateDocumentText(
      JSON.stringify({ ...employeeForm, protocolVersion: "9.0" }),
    );
    expect(result.ok).toBe(false);
  });

  it("rejects documents above the byte limit", () => {
    const result = validateDocumentText(" ".repeat(MAX_DOCUMENT_BYTES + 1));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain("byte limit");
  });

  it("rejects excessive depth before recursive schema parsing", () => {
    let root: Record<string, unknown> = {
      id: "deep-0",
      component: "Stack",
    };
    const document = {
      protocolVersion: "1.0",
      id: "deep",
      locale: "en",
      direction: "ltr",
      root,
    };
    for (let depth = 1; depth <= MAX_DOCUMENT_DEPTH + 1; depth += 1) {
      const child = { id: `deep-${depth}`, component: "Stack" };
      root["children"] = [child];
      root = child;
    }

    const result = validateDocumentText(JSON.stringify(document));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain("nesting depth");
  });

  it("rejects excessive node counts", () => {
    const children = Array.from(
      { length: MAX_DOCUMENT_NODES },
      (_, index) => ({
        id: `node-${index}`,
        component: "Text",
      }),
    );
    const result = validateDocumentText(
      JSON.stringify({
        protocolVersion: "1.0",
        id: "too-many",
        locale: "en",
        direction: "ltr",
        root: { id: "root", component: "Stack", children },
      }),
    );
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain("node limit");
  });
});
