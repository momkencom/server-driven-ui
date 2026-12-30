import { describe, expect, it } from "vitest";
import {
  createJsonDocumentRegistry,
  parseJsonDocument,
  SduiJsonDocumentError,
} from "./index.js";

const employeeDocument = {
  protocolVersion: "1.0",
  id: "employees",
  locale: "ar",
  direction: "rtl",
  root: { id: "root", component: "Page", props: { title: "الموظفون" } },
};

describe("@momken/sdui-json", () => {
  it("parses a JSON string and validates it against the shared protocol", () => {
    expect(parseJsonDocument(JSON.stringify(employeeDocument))).toMatchObject({
      id: "employees",
      direction: "rtl",
    });
  });

  it("accepts an already parsed JSON value through the same validation boundary", () => {
    expect(parseJsonDocument(employeeDocument).id).toBe("employees");
  });

  it("distinguishes malformed JSON from schema-invalid JSON", () => {
    expect(() => parseJsonDocument("{")).toThrow(SduiJsonDocumentError);
    expect(() =>
      parseJsonDocument({ ...employeeDocument, protocolVersion: "2.0" }),
    ).toThrow(SduiJsonDocumentError);
  });

  it("creates a read-only lookup registry and rejects duplicate or mismatched IDs", () => {
    const registry = createJsonDocumentRegistry([
      { id: "employees", document: employeeDocument },
    ]);
    expect(registry.get("employees")?.id).toBe("employees");
    expect(registry.get("missing")).toBeUndefined();
    expect(registry.ids()).toEqual(["employees"]);
    expect(() =>
      createJsonDocumentRegistry([
        { id: "employees", document: employeeDocument },
        { id: "employees", document: employeeDocument },
      ]),
    ).toThrow("unique");
    expect(() =>
      createJsonDocumentRegistry([{ id: "staff", document: employeeDocument }]),
    ).toThrow("must match");
  });

  it("returns a provider compatible with host document-provider contracts", async () => {
    const registry = createJsonDocumentRegistry([
      { id: "employees", document: JSON.stringify(employeeDocument) },
    ]);
    const provider = registry.asProvider();
    await expect(provider.get("employees")).resolves.toMatchObject({
      id: "employees",
    });
  });
});
