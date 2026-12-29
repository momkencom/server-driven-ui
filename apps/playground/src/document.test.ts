import { describe, expect, it } from "vitest";
import dashboard from "../../../examples/documents/dashboard.json";
import employeeForm from "../../../examples/documents/employee-form.json";
import { MAX_DOCUMENT_BYTES, validateDocumentText } from "./document.js";

describe("validateDocumentText", () => {
  it("accepts maintained protocol v1.0 fixtures", () => {
    expect(validateDocumentText(JSON.stringify(employeeForm)).ok).toBe(true);
    expect(validateDocumentText(JSON.stringify(dashboard)).ok).toBe(true);
  });

  it("rejects malformed JSON", () => {
    const result = validateDocumentText("{");
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain("JSON");
  });

  it("rejects unsupported protocol versions", () => {
    const result = validateDocumentText(JSON.stringify({ ...employeeForm, protocolVersion: "9.0" }));
    expect(result.ok).toBe(false);
  });

  it("rejects documents above the byte limit", () => {
    const result = validateDocumentText(" ".repeat(MAX_DOCUMENT_BYTES + 1));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain("byte limit");
  });
});
