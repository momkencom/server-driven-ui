import { describe, expect, it, vi } from "vitest";
import type { DocumentSource, UiDocument } from "@momken/sdui-core";
import { createReactDocumentLoader } from "./document-loader.js";

const sample: UiDocument = {
  protocolVersion: "1.0",
  id: "profile",
  locale: "en",
  direction: "ltr",
  theme: { mode: "light", density: "comfortable" },
  root: { id: "root", component: "Page" },
};

describe("createReactDocumentLoader", () => {
  it("loads a document and passes it to the existing renderer", async () => {
    const getDocument = vi.fn().mockResolvedValue(sample);
    const source: DocumentSource = { getDocument };
    const render = vi.fn((document: UiDocument) => ({
      renderedDocumentId: document.id,
    }));
    const load = createReactDocumentLoader(source, render);

    await expect(load("profile")).resolves.toEqual({
      renderedDocumentId: "profile",
    });
    expect(getDocument).toHaveBeenCalledWith("profile", undefined);
    expect(render).toHaveBeenCalledWith(sample);
  });

  it("does not render when source loading fails", async () => {
    const getDocument = vi.fn().mockRejectedValue(new Error("offline"));
    const render = vi.fn();
    const load = createReactDocumentLoader({ getDocument }, render);

    await expect(load("profile")).rejects.toThrow("offline");
    expect(render).not.toHaveBeenCalled();
  });

  it("forwards request options to the source", async () => {
    const controller = new AbortController();
    const getDocument = vi.fn().mockResolvedValue(sample);
    const load = createReactDocumentLoader(
      { getDocument },
      (document) => document,
    );

    await load("profile", { signal: controller.signal });
    expect(getDocument).toHaveBeenCalledWith("profile", {
      signal: controller.signal,
    });
  });
});
