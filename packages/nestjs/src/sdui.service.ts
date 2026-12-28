import {
  parseActionDefinition,
  parseActionRequest,
  validateActionInput,
  type ActionDefinition,
  type ActionRequest,
} from "@momken/sdui-actions";
import { parseUiDocument, type UiDocument } from "@momken/sdui-core";

export interface SduiRequestContext {
  readonly request: unknown;
  readonly principal?: unknown;
  readonly tenantId?: string;
  readonly [key: string]: unknown;
}

export interface SduiDocumentProvider {
  get(documentId: string, context: SduiRequestContext): unknown | Promise<unknown>;
}

export interface SduiActionRegistration {
  definition: ActionDefinition;
  execute(
    input: Record<string, string | number | boolean>,
    context: SduiRequestContext,
    request: ActionRequest,
  ): unknown | Promise<unknown>;
}

export interface SduiAuditEvent {
  readonly requestId: string;
  readonly actionId: string;
  readonly outcome: "completed";
}

export interface NestSduiServiceOptions {
  documents: SduiDocumentProvider;
  actions: readonly SduiActionRegistration[];
  createContext(request: unknown): SduiRequestContext | Promise<SduiRequestContext>;
  authorizeDocument(
    context: SduiRequestContext,
    documentId: string,
  ): void | Promise<void>;
  authorizeAction(
    context: SduiRequestContext,
    definition: ActionDefinition,
    request: ActionRequest,
  ): void | Promise<void>;
  audit?(event: SduiAuditEvent, context: SduiRequestContext): void | Promise<void>;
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

/**
 * Application-facing service. Authentication, tenant resolution and all
 * authorization decisions remain owned by the host application.
 */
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
      request = parseActionRequest(
        this.getActionDefinition(actionId),
        input,
      );
    } catch (error) {
      if (error instanceof SduiAdapterError) throw error;
      throw new SduiAdapterError("Action request is invalid.", 400);
    }

    const registration = this.actions.get(actionId);
    if (!registration) {
      throw new SduiAdapterError("Action is not registered.", 404);
    }
    const validation = validateActionInput(
      registration.definition,
      request.input,
    );
    if (!validation.valid) {
      throw new SduiAdapterError("Action input is invalid.", 400);
    }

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
        {
          requestId: request.requestId,
          actionId,
          outcome: "completed",
        },
        context,
      );
    }
    return result;
  }

  private getActionDefinition(actionId: string): ActionDefinition {
    const registration = this.actions.get(actionId);
    if (!registration) {
      throw new SduiAdapterError("Action is not registered.", 404);
    }
    return registration.definition;
  }
}
