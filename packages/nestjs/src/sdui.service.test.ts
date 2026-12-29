import { describe, expect, it, vi } from "vitest";
import { NestSduiService, SduiAdapterError } from "./sdui.service.js";

const doc = {
  protocolVersion: "1.0",
  id: "employees",
  locale: "en",
  direction: "ltr",
  root: { id: "root", component: "Page" },
};
const action = {
  actionVersion: "1.0" as const,
  id: "employee.create",
  label: { en: "Create", ar: "إنشاء" },
  permission: "employees.create",
  input: [
    { name: "name", type: "string" as const, required: true, maxLength: 80 },
  ],
  idempotency: "required" as const,
  destructive: false,
  audit: true,
};

describe("NestSduiService request-scoped data queries", () => {
  const context = { tenantId: "tenant-a", principal: "user-a" };
  const input = { sourceId: "departments", query: "sci", locale: "en" };

  it("creates a query service from each authenticated request context and authorizes the source before execution", async () => {
    const searchLov = vi.fn().mockResolvedValue({ items: [], hasMore: false });
    const createQueryService = vi.fn(() => ({
      searchLov,
      hydrateLovSelection: vi.fn(),
      queryGrid: vi.fn(),
    }));
    const authorizeQuery = vi.fn();
    const service = new NestSduiService({
      documents: { get: () => doc },
      actions: [],
      createContext: () => context,
      authorizeDocument: () => undefined,
      authorizeAction: () => undefined,
      createQueryService,
      authorizeQuery,
    });
    await service.executeQuery("lov.search", input, {});
    expect(createQueryService).toHaveBeenCalledWith(context);
    expect(authorizeQuery).toHaveBeenCalledWith(
      context,
      "lov.search",
      "departments",
    );
    expect(searchLov).toHaveBeenCalledWith(input);
  });

  it("does not execute a query when host authorization rejects the source", async () => {
    const searchLov = vi.fn();
    const service = new NestSduiService({
      documents: { get: () => doc },
      actions: [],
      createContext: () => context,
      authorizeDocument: () => undefined,
      authorizeAction: () => undefined,
      createQueryService: () => ({
        searchLov,
        hydrateLovSelection: vi.fn(),
        queryGrid: vi.fn(),
      }),
      authorizeQuery: () => {
        throw new Error("field access denied");
      },
    });
    await expect(service.executeQuery("lov.search", input, {})).rejects.toThrow(
      "field access denied",
    );
    expect(searchLov).not.toHaveBeenCalled();
  });

  it("rejects malformed query bodies and logical source identifiers", async () => {
    const service = new NestSduiService({
      documents: { get: () => doc },
      actions: [],
      createContext: () => context,
      authorizeDocument: () => undefined,
      authorizeAction: () => undefined,
      createQueryService: () => ({
        searchLov: vi.fn(),
        hydrateLovSelection: vi.fn(),
        queryGrid: vi.fn(),
      }),
      authorizeQuery: () => undefined,
    });
    await expect(
      service.executeQuery("lov.search", [], {}),
    ).rejects.toMatchObject({ statusCode: 400 });
    await expect(
      service.executeQuery(
        "lov.search",
        { ...input, sourceId: "https://evil.example" },
        {},
      ),
    ).rejects.toMatchObject({ statusCode: 400 });
  });

  it("fails closed when query providers or authorization callbacks are not configured", async () => {
    const service = new NestSduiService({
      documents: { get: () => doc },
      actions: [],
      createContext: () => context,
      authorizeDocument: () => undefined,
      authorizeAction: () => undefined,
    });
    await expect(
      service.executeQuery("lov.search", input, {}),
    ).rejects.toBeInstanceOf(SduiAdapterError);
  });
});

describe("NestSduiService document and action paths", () => {
  const context = { tenantId: "tenant-a", principal: "user-a" };
  it("authorizes before loading and validates a document", async () => {
    const get = vi.fn(() => doc);
    const authorizeDocument = vi.fn();
    const service = new NestSduiService({
      documents: { get },
      actions: [],
      createContext: () => context,
      authorizeDocument,
      authorizeAction: () => undefined,
    });
    await expect(service.getDocument("employees", {})).resolves.toMatchObject({
      id: "employees",
    });
    expect(authorizeDocument).toHaveBeenCalledOnce();
    expect(get).toHaveBeenCalledOnce();
  });

  it("does not execute actions when authorization fails", async () => {
    const execute = vi.fn();
    const service = new NestSduiService({
      documents: { get: () => doc },
      actions: [{ definition: action, execute }],
      createContext: () => context,
      authorizeDocument: () => undefined,
      authorizeAction: () => {
        throw new Error("forbidden");
      },
    });
    await expect(
      service.executeAction(
        "employee.create",
        {
          requestId: "request-1",
          actionId: "employee.create",
          idempotencyKey: "create-employee-0001",
          input: { name: "Mona" },
        },
        {},
      ),
    ).rejects.toThrow("forbidden");
    expect(execute).not.toHaveBeenCalled();
  });
});
