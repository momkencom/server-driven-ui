import { describe, expect, it, vi } from "vitest";
import type { UiDocument } from "@momken/sdui-core";
import { createApiDocumentSource } from "./document-source.js";

const sample: UiDocument = {
  protocolVersion: "1.0",
  id: "profile",
  locale: "en",
  direction: "ltr",
  theme: { mode: "light", density: "comfortable" },
  root: { id: "root", component: "Page" },
};

describe("createApiDocumentSource", () => {
  it("delegates document loading and cancellation to the API client", async () => {
    const controller = new AbortController();
    const getDocument = vi.fn().mockResolvedValue(sample);
    const source = createApiDocumentSource({ getDocument });

    await expect(
      source.getDocument("profile", { signal: controller.signal }),
    ).resolves.toBe(sample);
    expect(getDocument).toHaveBeenCalledWith("profile", {
      signal: controller.signal,
    });
  });
});
