import {
  parseActionDefinition,
  parseActionRequest,
  validateActionInput,
  type ActionDefinition,
  type ActionRequest,
} from "@momken/sdui-actions";
import { parseUiDocument, type UiDocument } from "@momken/sdui-core";

export interface SduiRequestContext {
  readonly principal?: unknown;
  readonly tenantId?: string;
  readonly [key: string]: unknown;
}

export interface SduiDocumentProvider {
  get(
    documentId: string,
    context: SduiRequestContext,
  ): unknown | Promise<unknown>;
}

export interface SduiActionRegistration {
  definition: ActionDefinition;
  execute(
    input: Record<string, string | number | boolean>,
    context: SduiRequestContext,
    request: ActionRequest,
  ): unknown | Promise<unknown>;
}

export type SduiQueryOperation = "lov.search" | "lov.hydrate" | "grid.query";

/** Structural bridge to a request-scoped @momken/sdui-edu-erp-adapter query service. */
export interface SduiQueryService {
  searchLov(input: any): Promise<unknown>;
  hydrateLovSelection(input: any): Promise<unknown>;
  queryGrid(input: any): Promise<unknown>;
}

export interface SduiAuditEvent {
  readonly requestId: string;
  readonly actionId: string;
  readonly outcome: "completed";
}

export interface NestSduiServiceOptions {
  documents: SduiDocumentProvider;
  actions: readonly SduiActionRegistration[];
  createContext(
    request: unknown,
  ): SduiRequestContext | Promise<SduiRequestContext>;
  authorizeDocument(
    context: SduiRequestContext,
    documentId: string,
  ): void | Promise<void>;
  authorizeAction(
    context: SduiRequestContext,
    definition: ActionDefinition,
    request: ActionRequest,
  ): void | Promise<void>;
  /** Construct a fresh query service from the authenticated request context. Never capture a process-wide tenant scope. */
  createQueryService?(
    context: SduiRequestContext,
  ): SduiQueryService | Promise<SduiQueryService>;
  /** Authorize the logical source against the principal, tenant, model and field ACL before querying. */
  authorizeQuery?(
    context: SduiRequestContext,
    operation: SduiQueryOperation,
    sourceId: string,
  ): void | Promise<void>;
  audit?(
    event: SduiAuditEvent,
    context: SduiRequestContext,
  ): void | Promise<void>;
}

export class SduiAdapterError extends Error {
  constructor(
    message: string,
    readonly statusCode: number,
  ) {
    super(message);
    this.name = "SduiAdapterError";
  }
}

/** Application-facing service. Authentication, tenant resolution and all authorization decisions remain host-owned. */
export class NestSduiService {
  private readonly actions: ReadonlyMap<string, SduiActionRegistration>;

  constructor(private readonly options: NestSduiServiceOptions) {
    const entries = options.actions.map((registration) => {
      const definition = parseActionDefinition(registration.definition);
      return [definition.id, { ...registration, definition }] as const;
    });
    if (new Set(entries.map(([id]) => id)).size !== entries.length) {
      throw new TypeError("Action identifiers must be unique.");
    }
    this.actions = new Map(entries);
  }

  async getDocument(documentId: string, request: unknown): Promise<UiDocument> {
    const context = await this.options.createContext(request);
    await this.options.authorizeDocument(context, documentId);
    const payload = await this.options.documents.get(documentId, context);
    if (payload === null || payload === undefined) {
      throw new SduiAdapterError("UI document was not found.", 404);
    }
    try {
      return parseUiDocument(payload);
    } catch {
      throw new SduiAdapterError("Stored UI document is invalid.", 500);
    }
  }

  async executeAction(
    actionId: string,
    input: unknown,
    requestContext: unknown,
  ): Promise<unknown> {
    const context = await this.options.createContext(requestContext);
    let request: ActionRequest;
    try {
      request = parseActionRequest(this.getActionDefinition(actionId), input);
    } catch (error) {
      if (error instanceof SduiAdapterError) throw error;
      throw new SduiAdapterError("Action request is invalid.", 400);
    }

    const registration = this.actions.get(actionId);
    if (!registration)
      throw new SduiAdapterError("Action is not registered.", 404);
    const validation = validateActionInput(
      registration.definition,
      request.input,
    );
    if (!validation.valid)
      throw new SduiAdapterError("Action input is invalid.", 400);

    await this.options.authorizeAction(
      context,
      registration.definition,
      request,
    );
    const result = await registration.execute(
      validation.values,
      context,
      request,
    );
    if (registration.definition.audit) {
      await this.options.audit?.(
        { requestId: request.requestId, actionId, outcome: "completed" },
        context,
      );
    }
    return result;
  }

  async executeQuery(
    operation: SduiQueryOperation,
    input: unknown,
    request: unknown,
  ): Promise<unknown> {
    if (!this.options.createQueryService || !this.options.authorizeQuery) {
      throw new SduiAdapterError(
        "Server-side queries are not configured.",
        404,
      );
    }
    if (typeof input !== "object" || input === null || Array.isArray(input)) {
      throw new SduiAdapterError("Query request is invalid.", 400);
    }
    const body = input as Record<string, unknown>;
    const sourceId =
      operation === "grid.query" ? body["dataSourceId"] : body["sourceId"];
    if (
      typeof sourceId !== "string" ||
      !/^[A-Za-z][A-Za-z0-9_.:-]{0,95}$/.test(sourceId)
    ) {
      throw new SduiAdapterError("Query source identifier is invalid.", 400);
    }

    const context = await this.options.createContext(request);
    const queryService = await this.options.createQueryService(context);
    await this.options.authorizeQuery(context, operation, sourceId);

    try {
      switch (operation) {
        case "lov.search":
          return await queryService.searchLov(body);
        case "lov.hydrate":
          return await queryService.hydrateLovSelection(body);
        case "grid.query":
          return await queryService.queryGrid(body);
      }
    } catch (error) {
      if (error instanceof SduiAdapterError) throw error;
      throw error;
    }
  }

  private getActionDefinition(actionId: string): ActionDefinition {
    const registration = this.actions.get(actionId);
    if (!registration)
      throw new SduiAdapterError("Action is not registered.", 404);
    return registration.definition;
  }
}
