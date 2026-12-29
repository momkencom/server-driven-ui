import { describe, expect, it, vi } from "vitest";
import { createSduiApiClient, SduiApiError } from "./client.js";

const document = {
  protocolVersion: "1.0",
  id: "employees",
  locale: "en",
  direction: "ltr",
  root: { id: "root", component: "Page" },
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

describe("createSduiApiClient", () => {
  it("loads and validates a UI document from a framework-neutral HTTP API", async () => {
    const fetcher = vi.fn(
      async (_input: RequestInfo | URL, _init?: RequestInit) =>
        jsonResponse(document),
    );
    const client = createSduiApiClient({
      baseUrl: "https://api.example.test/v1",
      fetch: fetcher,
    });
    await expect(client.getDocument("employees")).resolves.toMatchObject({
      id: "employees",
    });
    expect(fetcher).toHaveBeenCalledWith(
      "https://api.example.test/v1/sdui/documents/employees",
      expect.objectContaining({ method: "GET" }),
    );
  });

  it("supports dynamic headers, credentials and cancellation", async () => {
    const fetcher = vi.fn(
      async (_input: RequestInfo | URL, _init?: RequestInit) =>
        jsonResponse(document),
    );
    const controller = new AbortController();
    const client = createSduiApiClient({
      baseUrl: "https://api.example.test",
      fetch: fetcher,
      headers: async () => ({
        authorization: "Bearer rotated-token",
        "x-tenant": "tenant-a",
      }),
      credentials: "include",
    });
    await client.getDocument("employees", { signal: controller.signal });
    const init = fetcher.mock.calls[0]?.[1];
    expect(init?.credentials).toBe("include");
    expect(init?.signal).toBe(controller.signal);
    expect(new Headers(init?.headers).get("authorization")).toBe(
      "Bearer rotated-token",
    );
    expect(new Headers(init?.headers).get("x-tenant")).toBe("tenant-a");
  });

  it("posts action requests only when route and body action IDs match", async () => {
    const fetcher = vi.fn(
      async (_input: RequestInfo | URL, _init?: RequestInit) =>
        jsonResponse({ success: true }),
    );
    const client = createSduiApiClient({
      baseUrl: "https://api.example.test",
      fetch: fetcher,
    });
    const request = {
      requestId: "request-1",
      actionId: "employees.create",
      idempotencyKey: "employee-create-request-1",
      input: { name: "Mona" },
    };
    await client.executeAction("employees.create", request);
    expect(fetcher).toHaveBeenCalledWith(
      "https://api.example.test/sdui/actions/employees.create",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify(request),
      }),
    );
    await expect(
      client.executeAction("employees.delete", request),
    ).rejects.toThrow("must match");
  });

  it("uses fixed query routes for LOV search, hydration and grid queries", async () => {
    const fetcher = vi.fn(
      async (_input: RequestInfo | URL, _init?: RequestInit) =>
        jsonResponse({ items: [], rows: [], hasMore: false }),
    );
    const client = createSduiApiClient({
      baseUrl: "https://api.example.test",
      fetch: fetcher,
    });
    await client.searchLov({
      sourceId: "departments",
      query: "sci",
      locale: "en",
    });
    await client.hydrateLovSelection({
      sourceId: "departments",
      values: ["science"],
      locale: "en",
    });
    await client.queryGrid({ dataSourceId: "employees", pageSize: 20 });
    expect(fetcher.mock.calls.map((call) => call[0])).toEqual([
      "https://api.example.test/sdui/queries/lov/search",
      "https://api.example.test/sdui/queries/lov/hydrate",
      "https://api.example.test/sdui/queries/grid",
    ]);
  });

  it("surfaces bounded HTTP error details and status codes", async () => {
    const fetcher = vi.fn(
      async (_input: RequestInfo | URL, _init?: RequestInit) =>
        jsonResponse({ message: "Forbidden", code: "FORBIDDEN" }, 403),
    );
    const client = createSduiApiClient({
      baseUrl: "https://api.example.test",
      fetch: fetcher,
    });
    await expect(client.getDocument("employees")).rejects.toMatchObject({
      name: "SduiApiError",
      status: 403,
      code: "FORBIDDEN",
      message: "Forbidden",
    });
  });

  it("rejects invalid base URLs and API prefixes before making a request", () => {
    expect(() =>
      createSduiApiClient({ baseUrl: "javascript:alert(1)" }),
    ).toThrow();
    expect(() =>
      createSduiApiClient({
        baseUrl: "https://api.example.test",
        apiPrefix: "../admin",
      }),
    ).toThrow();
  });

  it("rejects a validly shaped document whose ID does not match the requested document", async () => {
    const fetcher = vi.fn(
      async (_input: RequestInfo | URL, _init?: RequestInit) =>
        jsonResponse({ ...document, id: "other" }),
    );
    const client = createSduiApiClient({
      baseUrl: "https://api.example.test",
      fetch: fetcher,
    });
    await expect(client.getDocument("employees")).rejects.toThrow(
      "does not match",
    );
  });
});
