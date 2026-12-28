import { describe, expect, it, vi } from "vitest";
import { NestSduiService, SduiAdapterError } from "./sdui.service.js";

const document = {
  protocolVersion: "1.0",
  id: "employee-list",
  locale: "en",
  direction: "ltr",
  root: { id: "root", component: "Page" },
};

const action = {
  actionVersion: "1.0" as const,
  id: "employee.create",
  label: { en: "Create employee", ar: "إنشاء موظف" },
  permission: "employees.create",
  input: [
    {
      name: "name",
      type: "string" as const,
      required: true,
      maxLength: 80,
    },
  ],
  idempotency: "required" as const,
  destructive: false,
  audit: true,
};

function createService(
  overrides: Partial<ConstructorParameters<typeof NestSduiService>[0]> = {},
) {
  const execute = vi.fn().mockResolvedValue({ id: "employee-1" });
  const authorizeDocument = vi.fn().mockResolvedValue(undefined);
  const authorizeAction = vi.fn().mockResolvedValue(undefined);
  const getDocument = vi.fn().mockResolvedValue(document);
  const audit = vi.fn().mockResolvedValue(undefined);
  const service = new NestSduiService({
    documents: overrides.documents ?? { get: getDocument },
    actions: overrides.actions ?? [{ definition: action, execute }],
    createContext:
      overrides.createContext ?? ((request) => ({ principal: request })),
    authorizeDocument: overrides.authorizeDocument ?? authorizeDocument,
    authorizeAction: overrides.authorizeAction ?? authorizeAction,
    audit: overrides.audit ?? audit,
  });
  return {
    service,
    execute,
    authorizeDocument,
    authorizeAction,
    getDocument,
    audit,
  };
}

describe("NestSduiService.getDocument", () => {
  it("authorizes before loading and validates the server document", async () => {
    const { service, authorizeDocument, getDocument } = createService();
    const request = { userId: "user-1" };
    const result = await service.getDocument("employee-list", request);
    expect(result.id).toBe("employee-list");
    expect(authorizeDocument).toHaveBeenCalledWith(
      expect.objectContaining({ principal: request }),
      "employee-list",
    );
    expect(getDocument).toHaveBeenCalledOnce();
  });

  it("rejects invalid documents rather than returning unvalidated payloads", async () => {
    const { service } = createService({
      documents: {
        get: async () => ({ ...document, protocolVersion: "99.0" }),
      },
    });
    await expect(
      service.getDocument("employee-list", {}),
    ).rejects.toThrow();
  });

  it("does not load a document when authorization fails", async () => {
    const getDocument = vi.fn();
    const { service } = createService({
      documents: { get: getDocument },
      authorizeDocument: async () => {
        throw new Error("forbidden");
      },
    });
    await expect(
      service.getDocument("employee-list", {}),
    ).rejects.toThrow("forbidden");
    expect(getDocument).not.toHaveBeenCalled();
  });
});

describe("NestSduiService.executeAction", () => {
  const request = {
    requestId: "request-001",
    actionId: "employee.create",
    idempotencyKey: "employee-create-000001",
    input: { name: "Mona" },
  };

  it("validates, authorizes, executes, and audits a registered action", async () => {
    const { service, execute, authorizeAction, audit } = createService();
    const result = await service.executeAction("employee.create", request, {});
    expect(result).toEqual({ id: "employee-1" });
    expect(authorizeAction).toHaveBeenCalledOnce();
    expect(execute).toHaveBeenCalledWith(
      { name: "Mona" },
      expect.any(Object),
      expect.any(Object),
    );
    expect(audit).toHaveBeenCalledOnce();
  });

  it("rejects unknown action identifiers", async () => {
    const { service, execute } = createService();
    await expect(
      service.executeAction("employee.delete", request, {}),
    ).rejects.toBeInstanceOf(SduiAdapterError);
    expect(execute).not.toHaveBeenCalled();
  });

  it("rejects invalid input before authorization or execution", async () => {
    const { service, authorizeAction, execute } = createService();
    await expect(
      service.executeAction(
        "employee.create",
        { ...request, input: { name: 42 } },
        {},
      ),
    ).rejects.toBeInstanceOf(SduiAdapterError);
    expect(authorizeAction).not.toHaveBeenCalled();
    expect(execute).not.toHaveBeenCalled();
  });

  it("requires the action URL identifier to match the request body", async () => {
    const { service, execute } = createService();
    await expect(
      service.executeAction("employee.update", request, {}),
    ).rejects.toBeInstanceOf(SduiAdapterError);
    expect(execute).not.toHaveBeenCalled();
  });

  it("does not execute when host authorization fails", async () => {
    const { service, execute, audit } = createService({
      authorizeAction: async () => {
        throw new Error("forbidden");
      },
    });
    await expect(
      service.executeAction("employee.create", request, {}),
    ).rejects.toThrow("forbidden");
    expect(execute).not.toHaveBeenCalled();
    expect(audit).not.toHaveBeenCalled();
  });

  it("maps invalid or missing requests to a client error", async () => {
    const { service } = createService();
    await expect(
      service.executeAction("employee.create", {}, {}),
    ).rejects.toMatchObject({ statusCode: 400 });
  });
});
