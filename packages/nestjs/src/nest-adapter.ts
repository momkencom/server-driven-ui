import { NestSduiService, SduiAdapterError } from "./sdui.service.js";

type ClassDecoratorFactory = (path?: string) => ClassDecorator;
type MethodDecoratorFactory = (path?: string) => MethodDecorator;
type ParameterDecoratorFactory = (name?: string) => ParameterDecorator;
type NestClass = new (...args: any[]) => any;

export interface NestCommonAdapter {
  Controller: ClassDecoratorFactory;
  Get: MethodDecoratorFactory;
  Post: MethodDecoratorFactory;
  Req: ParameterDecoratorFactory;
  Param: ParameterDecoratorFactory;
  Body: ParameterDecoratorFactory;
  Inject(token: unknown): ParameterDecorator;
  Module(metadata: {
    controllers?: NestClass[];
    providers?: unknown[];
    exports?: unknown[];
  }): ClassDecorator;
  UseGuards?(...guards: unknown[]): ClassDecorator;
  HttpException?: new (message: string, status: number) => Error;
}

export interface NestSduiModuleOptions {
  common: NestCommonAdapter;
  service: NestSduiService;
  guards?: readonly unknown[];
}

/** Creates a real NestJS controller while keeping NestJS out of this package's runtime dependencies. */
export function createNestSduiController(
  common: NestCommonAdapter,
  guards: readonly unknown[] = [],
) {
  class SduiController {
    constructor(readonly service: NestSduiService) {}

    async getDocument(documentId: string, request: unknown) {
      try {
        return await this.service.getDocument(documentId, request);
      } catch (error) {
        throw toNestError(error, common);
      }
    }

    async executeAction(actionId: string, body: unknown, request: unknown) {
      try {
        return await this.service.executeAction(actionId, body, request);
      } catch (error) {
        throw toNestError(error, common);
      }
    }

    async searchLov(body: unknown, request: unknown) {
      try {
        return await this.service.executeQuery("lov.search", body, request);
      } catch (error) {
        throw toNestError(error, common);
      }
    }

    async hydrateLov(body: unknown, request: unknown) {
      try {
        return await this.service.executeQuery("lov.hydrate", body, request);
      } catch (error) {
        throw toNestError(error, common);
      }
    }

    async queryGrid(body: unknown, request: unknown) {
      try {
        return await this.service.executeQuery("grid.query", body, request);
      } catch (error) {
        throw toNestError(error, common);
      }
    }
  }

  common.Controller("sdui")(SduiController);
  common.Inject(NestSduiService)(SduiController, undefined, 0);

  const route = (
    method:
      | "getDocument"
      | "executeAction"
      | "searchLov"
      | "hydrateLov"
      | "queryGrid",
    decorator: MethodDecoratorFactory,
    path: string,
    parameters: readonly ("param" | "body" | "request")[],
  ) => {
    const descriptor = Object.getOwnPropertyDescriptor(
      SduiController.prototype,
      method,
    );
    if (!descriptor) throw new TypeError("Controller method is missing.");
    decorator(path)(SduiController.prototype, method, descriptor);
    parameters.forEach((kind, index) => {
      if (kind === "param")
        common.Param(method === "getDocument" ? "documentId" : "actionId")(
          SduiController.prototype,
          method,
          index,
        );
      else if (kind === "body")
        common.Body()(SduiController.prototype, method, index);
      else common.Req()(SduiController.prototype, method, index);
    });
  };

  route("getDocument", common.Get, "documents/:documentId", [
    "param",
    "request",
  ]);
  route("executeAction", common.Post, "actions/:actionId", [
    "param",
    "body",
    "request",
  ]);
  route("searchLov", common.Post, "queries/lov/search", ["body", "request"]);
  route("hydrateLov", common.Post, "queries/lov/hydrate", ["body", "request"]);
  route("queryGrid", common.Post, "queries/grid", ["body", "request"]);

  if (guards.length > 0) {
    if (!common.UseGuards)
      throw new TypeError(
        "The supplied NestJS adapter does not support guards.",
      );
    common.UseGuards(...guards)(SduiController);
  }
  return SduiController;
}

/** Returns a DynamicModule-compatible class with the configured controller and service. */
export function createNestSduiModule(options: NestSduiModuleOptions) {
  const Controller = createNestSduiController(options.common, options.guards);
  class SduiModule {}
  options.common.Module({
    controllers: [Controller],
    providers: [{ provide: NestSduiService, useValue: options.service }],
    exports: [NestSduiService],
  })(SduiModule);
  return SduiModule;
}

function toNestError(error: unknown, common: NestCommonAdapter): Error {
  if (error instanceof SduiAdapterError && common.HttpException) {
    return new common.HttpException(error.message, error.statusCode);
  }
  return error instanceof Error ? error : new Error("Unexpected SDUI error.");
}
