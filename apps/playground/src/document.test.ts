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

  it("accepts a document exactly at the configured byte limit", () => {
    const base = JSON.stringify(employeeForm);
    const baseBytes = new TextEncoder().encode(base).byteLength;
    const source = base + " ".repeat(MAX_DOCUMENT_BYTES - baseBytes);

    expect(new TextEncoder().encode(source).byteLength).toBe(MAX_DOCUMENT_BYTES);
    expect(validateDocumentText(source).ok).toBe(true);
  });

  it("measures UTF-8 bytes rather than JavaScript string length", () => {
    const source = " ".repeat(MAX_DOCUMENT_BYTES - 1) + "é";

    expect(source.length).toBe(MAX_DOCUMENT_BYTES);
    expect(new TextEncoder().encode(source).byteLength).toBe(
      MAX_DOCUMENT_BYTES + 1,
    );
    const result = validateDocumentText(source);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain("byte limit");
  });

  it("accepts a tree exactly at the configured depth limit", () => {
    const root: Record<string, unknown> = {
      id: "depth-0",
      component: "Stack",
    };
    let current = root;

    for (let depth = 1; depth < MAX_DOCUMENT_DEPTH; depth += 1) {
      const child: Record<string, unknown> = {
        id: `depth-${depth}`,
        component: "Stack",
      };
      current["children"] = [child];
      current = child;
    }

    const result = validateDocumentText(
      JSON.stringify({
        protocolVersion: "1.0",
        id: "depth-boundary",
        locale: "en",
        direction: "ltr",
        root,
      }),
    );

    expect(result.ok).toBe(true);
  });

  it("accepts a tree exactly at the configured node limit", () => {
    const children = Array.from(
      { length: MAX_DOCUMENT_NODES - 1 },
      (_, index) => ({
        id: `boundary-node-${index}`,
        component: "Text",
      }),
    );
    const result = validateDocumentText(
      JSON.stringify({
        protocolVersion: "1.0",
        id: "node-boundary",
        locale: "en",
        direction: "ltr",
        root: { id: "boundary-root", component: "Stack", children },
      }),
    );

    expect(result.ok).toBe(true);
  });

});
