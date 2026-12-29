import "reflect-metadata";
import * as nest from "@nestjs/common";
import type {
  INestApplication,
  CanActivate,
  ExecutionContext,
} from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { describe, expect, it, vi, beforeAll, afterAll } from "vitest";
import {
  createNestSduiModule,
  type NestCommonAdapter,
} from "./nest-adapter.js";
import { NestSduiService } from "./sdui.service.js";

const document = {
  protocolVersion: "1.0",
  id: "employee-list",
  locale: "en",
  direction: "ltr",
  theme: { mode: "system", density: "comfortable" },
  root: { id: "root", component: "Page" },
};

const actionDefinition = {
  actionVersion: "1.0" as const,
  id: "employee.create",
  label: { en: "Create employee", ar: "إنشاء موظف" },
  permission: "employees.create",
  input: [
    { name: "name", type: "string" as const, required: true, maxLength: 80 },
  ],
  idempotency: "required" as const,
  destructive: false,
  audit: true,
};

describe("NestJS HTTP integration", () => {
  let app: INestApplication;
  const execute = vi.fn().mockResolvedValue({ id: "employee-1" });
  const audit = vi.fn().mockResolvedValue(undefined);

  const authGuard: CanActivate = {
    canActivate(context: ExecutionContext) {
      const req = context
        .switchToHttp()
        .getRequest<{ headers: Record<string, string> }>();
      return req.headers["x-user"] === "demo-user";
    },
  };

  const service = new NestSduiService({
    documents: {
      get: async (documentId, context) => {
        if (context.tenantId !== "tenant-1")
          throw new nest.ForbiddenException();
        return { ...document, id: documentId };
      },
    },
    actions: [{ definition: actionDefinition, execute }],
    createContext: (requestValue) => {
      const request = requestValue as { headers?: Record<string, string> };
      return {
        principal: request.headers?.["x-user"],
        tenantId: request.headers?.["x-tenant"],
      };
    },
    authorizeDocument: (context) => {
      if (context.tenantId !== "tenant-1") throw new nest.ForbiddenException();
    },
    authorizeAction: (context) => {
      if (context.principal !== "demo-user")
        throw new nest.ForbiddenException();
    },
    audit,
  });

  beforeAll(async () => {
    const SduiModule = createNestSduiModule({
      common: nest as unknown as NestCommonAdapter,
      service,
      guards: [authGuard],
    });
    const moduleRef = await Test.createTestingModule({
      imports: [SduiModule],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it("serves validated UI documents through the real Nest router and guard", async () => {
    const response = await request(app.getHttpServer())
      .get("/sdui/documents/employee-list")
      .set("x-user", "demo-user")
      .set("x-tenant", "tenant-1")
      .expect(200);

    expect(response.body).toEqual(document);
  });

  it("blocks unauthenticated requests before the document provider runs", async () => {
    await request(app.getHttpServer())
      .get("/sdui/documents/employee-list")
      .set("x-tenant", "tenant-1")
      .expect(403);
  });

  it("validates, authorizes, executes, and audits actions over HTTP", async () => {
    const response = await request(app.getHttpServer())
      .post("/sdui/actions/employee.create")
      .set("x-user", "demo-user")
      .set("x-tenant", "tenant-1")
      .send({
        requestId: "request-001",
        actionId: "employee.create",
        idempotencyKey: "employee-create-000001",
        input: { name: "Mona" },
      })
      .expect(201);

    expect(response.body).toEqual({ id: "employee-1" });
    expect(execute).toHaveBeenCalledOnce();
    expect(audit).toHaveBeenCalledWith(
      expect.objectContaining({
        requestId: "request-001",
        actionId: "employee.create",
        outcome: "completed",
      }),
      expect.objectContaining({ tenantId: "tenant-1" }),
    );
  });

  it("maps invalid action payloads to HTTP 400 without executing handlers", async () => {
    await request(app.getHttpServer())
      .post("/sdui/actions/employee.create")
      .set("x-user", "demo-user")
      .set("x-tenant", "tenant-1")
      .send({
        requestId: "request-002",
        actionId: "employee.create",
        idempotencyKey: "employee-create-000002",
        input: { name: 42 },
      })
      .expect(400);

    expect(execute).toHaveBeenCalledOnce();
  });
});
