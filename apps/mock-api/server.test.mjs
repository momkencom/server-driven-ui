import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { createMockApiServer } from "./server.mjs";

const server = createMockApiServer();
let baseUrl;

before(async () => {
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  baseUrl = `http://127.0.0.1:${address.port}`;
});

after(async () => {
  await new Promise((resolve, reject) =>
    server.close((error) => (error ? reject(error) : resolve())),
  );
});

describe("SDUI mock API", () => {
  it("exposes a health endpoint with protocol metadata", async () => {
    const response = await fetch(`${baseUrl}/health`);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), {
      status: "ok",
      service: "momken-sdui-mock-api",
      protocolVersion: "1.0",
    });
  });

  it("serves a known protocol document by ID", async () => {
    const response = await fetch(
      `${baseUrl}/v1/sdui/documents/employees.create`,
    );
    const document = await response.json();
    assert.equal(response.status, 200);
    assert.equal(document.id, "employees.create");
    assert.equal(document.protocolVersion, "1.0");
  });

  it("returns a stable 404 for unknown documents", async () => {
    const response = await fetch(
      `${baseUrl}/v1/sdui/documents/does.not.exist`,
    );
    assert.equal(response.status, 404);
    assert.equal((await response.json()).code, "DOCUMENT_NOT_FOUND");
  });

  it(
    "accepts a matching action request and returns an ActionResult",
    async () => {
      const response = await fetch(
        `${baseUrl}/v1/sdui/actions/employees.create`,
        {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            requestId: "request-001",
            actionId: "employees.create",
            idempotencyKey: "mock-idempotency-0001",
            input: { fullName: "Mona" },
          }),
        },
      );
      assert.equal(response.status, 200);
      assert.deepEqual(await response.json(), {
        requestId: "request-001",
        status: "completed",
        result: {
          message: "Mock action completed",
          recordId: "mock-employee-001",
        },
      });
    },
  );

  it("rejects an action route/body ID mismatch", async () => {
    const response = await fetch(
      `${baseUrl}/v1/sdui/actions/employees.create`,
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          requestId: "request-002",
          actionId: "employees.delete",
          input: {},
        }),
      },
    );
    assert.equal(response.status, 400);
    assert.equal((await response.json()).code, "ACTION_ID_MISMATCH");
  });

  it("serves localized LOV search and hydration pages", async () => {
    const search = await fetch(`${baseUrl}/v1/sdui/queries/lov/search`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        sourceId: "departments",
        query: "science",
        locale: "en",
      }),
    });
    const page = await search.json();
    assert.equal(search.status, 200);
    assert.equal(page.items[0].value, "science");
    assert.equal(page.hasMore, false);

    const hydrate = await fetch(`${baseUrl}/v1/sdui/queries/lov/hydrate`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        sourceId: "departments",
        values: ["science"],
        locale: "ar",
      }),
    });
    assert.equal(hydrate.status, 200);
    assert.equal((await hydrate.json()).items[0].label.ar, "العلوم");
  });

  it("serves a bounded employee grid page", async () => {
    const response = await fetch(`${baseUrl}/v1/sdui/queries/grid`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ dataSourceId: "employees.list", pageSize: 25 }),
    });
    const page = await response.json();
    assert.equal(response.status, 200);
    assert.ok(page.rows.length > 0);
    assert.equal(page.hasMore, false);
    assert.ok(page.rows.every((row) => typeof row.id === "string"));
  });

  it("rejects malformed JSON and oversized request bodies", async () => {
    const malformed = await fetch(`${baseUrl}/v1/sdui/queries/grid`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "{",
    });
    assert.equal(malformed.status, 400);
    assert.equal((await malformed.json()).code, "INVALID_JSON");

    const oversized = await fetch(`${baseUrl}/v1/sdui/queries/grid`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ value: "x".repeat(70_000) }),
    });
    assert.equal(oversized.status, 413);
    assert.equal((await oversized.json()).code, "BODY_TOO_LARGE");
  });

  it("handles CORS preflight for the local Playground origin", async () => {
    const response = await fetch(
      `${baseUrl}/v1/sdui/documents/employees.create`,
      {
        method: "OPTIONS",
        headers: {
          origin: "http://127.0.0.1:4173",
          "access-control-request-method": "GET",
          "access-control-request-headers": "content-type",
        },
      },
    );
    assert.equal(response.status, 204);
    assert.equal(
      response.headers.get("access-control-allow-origin"),
      "http://127.0.0.1:4173",
    );
  });
});
