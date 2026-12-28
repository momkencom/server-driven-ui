import {
  NestSduiService,
  SduiAdapterError,
} from "./sdui.service.js";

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

/**
 * Creates a real NestJS controller without importing NestJS into this package's
 * runtime graph. Pass decorators from @nestjs/common owned by the host app.
 */
export function createNestSduiController(
  common: NestCommonAdapter,
  guards: readonly unknown[] = [],
) {
  class SduiController {
    constructor(private readonly service: NestSduiService) {}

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
  }

  common.Controller("sdui")(SduiController);
  common.Inject(NestSduiService)(SduiController, undefined, 0);

  const getDescriptor = Object.getOwnPropertyDescriptor(
    SduiController.prototype,
    "getDocument",
  );
  if (!getDescriptor) throw new TypeError("Controller method is missing.");
  common.Get("documents/:documentId")(
    SduiController.prototype,
    "getDocument",
    getDescriptor,
  );
  common.Param("documentId")(SduiController.prototype, "getDocument", 0);
  common.Req()(SduiController.prototype, "getDocument", 1);

  const actionDescriptor = Object.getOwnPropertyDescriptor(
    SduiController.prototype,
    "executeAction",
  );
  if (!actionDescriptor) throw new TypeError("Controller method is missing.");
  common.Post("actions/:actionId")(
    SduiController.prototype,
    "executeAction",
    actionDescriptor,
  );
  common.Param("actionId")(SduiController.prototype, "executeAction", 0);
  common.Body()(SduiController.prototype, "executeAction", 1);
  common.Req()(SduiController.prototype, "executeAction", 2);

  if (guards.length > 0) {
    if (!common.UseGuards) {
      throw new TypeError("The supplied NestJS adapter does not support guards.");
    }
    common.UseGuards(...guards)(SduiController);
  }
  return SduiController;
}

/**
 * Returns a NestJS DynamicModule-compatible class with the controller and
 * preconfigured service registered. Authentication guards are optional and
 * should normally be supplied by the host application.
 */
export function createNestSduiModule(options: NestSduiModuleOptions) {
  const Controller = createNestSduiController(
    options.common,
    options.guards,
  );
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
