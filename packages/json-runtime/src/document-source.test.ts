import { describe, expect, it } from "vitest";
import { DocumentSourceNotFoundError } from "@momken/sdui-core";
import { createJsonDocumentRegistry } from "./json-document.js";
import { createJsonDocumentSource } from "./document-source.js";

const sample = {
  protocolVersion: "1.0",
  id: "profile",
  locale: "en",
  direction: "ltr",
  theme: { mode: "light", density: "comfortable" },
  root: { id: "root", component: "Page" },
};

describe("createJsonDocumentSource", () => {
  it("resolves the same validated document through the async source contract", async () => {
    const registry = createJsonDocumentRegistry([
      { id: "profile", document: sample },
    ]);
    const source = createJsonDocumentSource(registry);

    await expect(source.getDocument("profile")).resolves.toMatchObject(sample);
  });

  it("fails explicitly when a document ID is not registered", async () => {
    const source = createJsonDocumentSource(createJsonDocumentRegistry([]));

    await expect(source.getDocument("missing")).rejects.toBeInstanceOf(
      DocumentSourceNotFoundError,
    );
  });
});
