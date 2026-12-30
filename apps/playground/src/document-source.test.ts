import { describe, expect, it, vi } from "vitest";
import type { UiDocument } from "@momken/sdui-core";
import { createJsonDocumentRegistry } from "@momken/sdui-json";
import { createPlaygroundDocumentSource } from "./document-source.js";

const documentValue: UiDocument = {
  protocolVersion: "1.0",
  id: "profile",
  locale: "en",
  direction: "ltr",
  theme: { mode: "light", density: "comfortable" },
  root: { id: "root", component: "Page" },
};

describe("createPlaygroundDocumentSource", () => {
  it(
    "loads local JSON documents through the shared source contract",
    async () => {
      const registry = createJsonDocumentRegistry([
        { id: "profile", document: documentValue },
      ]);
      const source = createPlaygroundDocumentSource({
        mode: "json",
        registry,
      });

      await expect(source.getDocument("profile")).resolves.toEqual(
        documentValue,
      );
    },
  );

  it(
    "loads and validates HTTP documents through the API client",
    async () => {
      const registry = createJsonDocumentRegistry([]);
      const fetcher = vi.fn<typeof fetch>().mockResolvedValue(
        new Response(JSON.stringify(documentValue), {
          status: 200,
          headers: { "content-type": "application/json" },
        }),
      );
      const source = createPlaygroundDocumentSource({
        mode: "http",
        registry,
        baseUrl: "https://example.test/v1",
        fetch: fetcher,
      });

      await expect(source.getDocument("profile")).resolves.toEqual(
        documentValue,
      );
      expect(fetcher).toHaveBeenCalledWith(
        "https://example.test/v1/sdui/documents/profile",
        expect.objectContaining({ method: "GET" }),
      );
    },
  );

  it("rejects HTTP mode without a configured base URL", () => {
    expect(() =>
      createPlaygroundDocumentSource({
        mode: "http",
        registry: createJsonDocumentRegistry([]),
      }),
    ).toThrow("Enter an HTTP API base URL.");
  });
});
