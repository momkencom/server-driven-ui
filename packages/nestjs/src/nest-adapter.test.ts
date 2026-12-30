import { describe, expect, it, vi } from "vitest";
import {
  createNestSduiController,
  createNestSduiModule,
} from "./nest-adapter.js";
import { NestSduiService } from "./sdui.service.js";

function createCommon() {
  const routes: Array<{ method: string; path: string }> = [];
  const parameters: Array<{
    method: string;
    kind: string;
    index: number;
  }> = [];
  const modules: unknown[] = [];
  const common = {
    Controller: vi.fn(() => (target: Function) => {
      Object.defineProperty(target, "controllerPath", { value: "sdui" });
    }),
    Get: vi.fn((path: string) => (target: object, key: string | symbol) => {
      routes.push({ method: String(key), path: `GET ${path}` });
    }),
    Post: vi.fn((path: string) => (target: object, key: string | symbol) => {
      routes.push({ method: String(key), path: `POST ${path}` });
    }),
    Req: vi.fn(() => (_target: object, key: string | symbol, index: number) => {
      parameters.push({ method: String(key), kind: "request", index });
    }),
    Param: vi.fn(
      (name: string) =>
        (_target: object, key: string | symbol, index: number) => {
          parameters.push({
            method: String(key),
            kind: `param:${name}`,
            index,
          });
        },
    ),
    Body: vi.fn(
      () => (_target: object, key: string | symbol, index: number) => {
        parameters.push({ method: String(key), kind: "body", index });
      },
    ),
    Inject: vi.fn(() => () => undefined),
    Module: vi.fn((metadata: unknown) => (target: Function) => {
      modules.push({ target, metadata });
    }),
    UseGuards: vi.fn(() => () => undefined),
  };
  return { common, routes, parameters, modules };
}

const service = new NestSduiService({
  documents: { get: () => ({}) },
  actions: [],
  createContext: () => ({}),
  authorizeDocument: () => undefined,
  authorizeAction: () => undefined,
});

describe("createNestSduiController", () => {
  it("registers the document and action HTTP routes with explicit parameters", () => {
    const { common, routes, parameters } = createCommon();
    createNestSduiController(common, ["AuthGuard"]);
    expect(routes).toEqual([
      { method: "getDocument", path: "GET documents/:documentId" },
      { method: "executeAction", path: "POST actions/:actionId" },
      { method: "searchLov", path: "POST queries/lov/search" },
      { method: "hydrateLov", path: "POST queries/lov/hydrate" },
      { method: "queryGrid", path: "POST queries/grid" },
    ]);
    expect(parameters).toEqual(
      expect.arrayContaining([
        { method: "getDocument", kind: "param:documentId", index: 0 },
        { method: "getDocument", kind: "request", index: 1 },
        { method: "executeAction", kind: "param:actionId", index: 0 },
        { method: "executeAction", kind: "body", index: 1 },
        { method: "executeAction", kind: "request", index: 2 },
        { method: "searchLov", kind: "body", index: 0 },
        { method: "searchLov", kind: "request", index: 1 },
        { method: "hydrateLov", kind: "body", index: 0 },
        { method: "hydrateLov", kind: "request", index: 1 },
        { method: "queryGrid", kind: "body", index: 0 },
        { method: "queryGrid", kind: "request", index: 1 },
      ]),
    );
    expect(common.UseGuards).toHaveBeenCalledWith("AuthGuard");
  });

  it("registers a ready-to-import NestJS module with its configured service", () => {
    const { common, modules } = createCommon();
    const moduleType = createNestSduiModule({ common, service });
    expect(moduleType).toBeDefined();
    expect(modules).toHaveLength(1);
    expect(common.Module).toHaveBeenCalledWith(
      expect.objectContaining({
        controllers: [expect.any(Function)],
        providers: [{ provide: NestSduiService, useValue: service }],
        exports: [NestSduiService],
      }),
    );
  });

  it("rejects guards when the supplied decorator adapter cannot register them", () => {
    const { common } = createCommon();
    delete (common as Partial<typeof common>).UseGuards;
    expect(() => createNestSduiController(common, ["AuthGuard"])).toThrow(
      "does not support guards",
    );
  });
});
