import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { createMockApiServer } from "./server.mjs";

const server = createMockApiServer();
let baseUrl;

function test(name, fn) {
  return it(name, { timeout: 10_000 }, fn);
}

before(async () => {
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  baseUrl = `http://127.0.0.1:${address.port}`;
});

after(() => {
  server.close();
  server.closeAllConnections();
  server.unref();
});

describe("SDUI mock API", () => {
  test("exposes a health endpoint with protocol metadata", async () => {
    const response = await fetch(`${baseUrl}/health`);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), {
      status: "ok",
      service: "momken-sdui-mock-api",
      protocolVersion: "1.0",
    });
  });

  test("serves a known protocol document by ID", async () => {
    const response = await fetch(
      `${baseUrl}/v1/sdui/documents/employees.create`,
    );
    const document = await response.json();
    assert.equal(response.status, 200);
    assert.equal(document.id, "employees.create");
    assert.equal(document.protocolVersion, "1.0");
  });

  test("returns a stable 404 for unknown documents", async () => {
    const response = await fetch(`${baseUrl}/v1/sdui/documents/does.not.exist`);
    assert.equal(response.status, 404);
    assert.equal((await response.json()).code, "DOCUMENT_NOT_FOUND");
  });

  test("accepts a matching action request and returns an ActionResult", async () => {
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
  });

  test("rejects an action route/body ID mismatch", async () => {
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

  test("serves localized LOV search and hydration pages", async () => {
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

  test("serves cursor-paginated employee grid pages", async () => {
    const firstResponse = await fetch(`${baseUrl}/v1/sdui/queries/grid`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ dataSourceId: "employees.list", pageSize: 2 }),
    });
    const firstPage = await firstResponse.json();
    assert.equal(firstResponse.status, 200);
    assert.equal(firstPage.rows.length, 2);
    assert.equal(firstPage.hasMore, true);
    assert.equal(typeof firstPage.nextCursor, "string");

    const secondResponse = await fetch(`${baseUrl}/v1/sdui/queries/grid`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        dataSourceId: "employees.list",
        pageSize: 2,
        cursor: firstPage.nextCursor,
      }),
    });
    const secondPage = await secondResponse.json();
    assert.equal(secondResponse.status, 200);
    assert.equal(secondPage.rows.length, 2);
    assert.notEqual(firstPage.rows[0].id, secondPage.rows[0].id);
    assert.equal(secondPage.hasMore, true);
  });

  test("rejects malformed JSON and oversized request bodies", async () => {
    const malformed = await fetch(`${baseUrl}/v1/sdui/queries/grid`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: "http://127.0.0.1:4173",
      },
      body: "{",
    });
    assert.equal(malformed.status, 400);
    assert.equal(
      malformed.headers.get("access-control-allow-origin"),
      "http://127.0.0.1:4173",
    );
    assert.equal((await malformed.json()).code, "INVALID_JSON");

    const oversized = await fetch(`${baseUrl}/v1/sdui/queries/grid`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ value: "x".repeat(70_000) }),
    });
    assert.equal(oversized.status, 413);
    assert.equal((await oversized.json()).code, "BODY_TOO_LARGE");
  });

  test("rejects CORS preflight from an untrusted origin", async () => {
    const response = await fetch(
      `${baseUrl}/v1/sdui/documents/employees.create`,
      {
        method: "OPTIONS",
        headers: { origin: "https://untrusted.example" },
      },
    );
    assert.equal(response.status, 403);
    assert.equal((await response.json()).code, "CORS_ORIGIN_DENIED");
  });

  test("handles CORS preflight for the local Playground origin", async () => {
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
