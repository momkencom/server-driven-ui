import type { ActionRequest } from "@momken/sdui-actions";
import { parseUiDocument, type UiDocument } from "@momken/sdui-core";

export interface SduiApiRequestOptions {
  readonly signal?: AbortSignal;
}

export interface SduiApiClientOptions {
  /** HTTP(S) origin or API base path, e.g. https://api.example.com/v1. */
  readonly baseUrl: string;
  /** Relative path prefix. Defaults to "sdui". */
  readonly apiPrefix?: string;
  /** Headers are resolved for every request so rotating credentials can be supplied safely. */
  readonly headers?: HeadersInit | (() => HeadersInit | Promise<HeadersInit>);
  readonly credentials?: RequestCredentials;
  /** Inject fetch for tests, SSR runtimes, or platform-specific networking. */
  readonly fetch?: typeof fetch;
}

export interface SearchLovRequest {
  readonly sourceId: string;
  readonly query: string;
  readonly locale: "ar" | "en";
  readonly cursor?: string;
}

export interface HydrateLovRequest {
  readonly sourceId: string;
  readonly values: readonly string[];
  readonly locale: "ar" | "en";
}

export interface GridQueryRequest {
  readonly dataSourceId: string;
  readonly pageSize: number;
  readonly search?: string;
  readonly cursor?: string;
  readonly sort?: readonly {
    readonly field: string;
    readonly direction: "asc" | "desc";
  }[];
  readonly filters?: readonly {
    readonly field: string;
    readonly operator: string;
    readonly value?: unknown;
  }[];
}

export class SduiApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code?: string,
  ) {
    super(message);
    this.name = "SduiApiError";
  }
}

export interface SduiApiClient {
  getDocument(
    documentId: string,
    options?: SduiApiRequestOptions,
  ): Promise<UiDocument>;
  executeAction(
    actionId: string,
    request: ActionRequest,
    options?: SduiApiRequestOptions,
  ): Promise<unknown>;
  searchLov<T = unknown>(
    request: SearchLovRequest,
    options?: SduiApiRequestOptions,
  ): Promise<T>;
  hydrateLovSelection<T = unknown>(
    request: HydrateLovRequest,
    options?: SduiApiRequestOptions,
  ): Promise<T>;
  queryGrid<T = unknown>(
    request: GridQueryRequest,
    options?: SduiApiRequestOptions,
  ): Promise<T>;
}

const IDENTIFIER = /^[A-Za-z][A-Za-z0-9_.:-]{0,95}$/;

function assertIdentifier(value: string, label: string): void {
  if (!IDENTIFIER.test(value))
    throw new TypeError(`${label} must be a valid SDUI identifier.`);
}

function resolveBaseUrl(value: string): URL {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new TypeError("SDUI API baseUrl must be an absolute HTTP(S) URL.");
  }
  if (
    (url.protocol !== "https:" && url.protocol !== "http:") ||
    url.username ||
    url.password ||
    url.search ||
    url.hash
  ) {
    throw new TypeError(
      "SDUI API baseUrl must be a credential-free HTTP(S) URL without query or fragment.",
    );
  }
  if (!url.pathname.endsWith("/")) url.pathname += "/";
  return url;
}

function normalizePrefix(value: string): string {
  const segments = value.split("/").filter(Boolean);
  if (
    segments.length === 0 ||
    segments.some(
      (segment) =>
        segment === "." ||
        segment === ".." ||
        !/^[A-Za-z0-9._~-]+$/.test(segment),
    )
  ) {
    throw new TypeError(
      "SDUI API prefix must contain safe relative path segments.",
    );
  }
  return segments.join("/");
}

function readErrorPayload(value: unknown): { message?: string; code?: string } {
  if (typeof value !== "object" || value === null || Array.isArray(value))
    return {};
  const record = value as Record<string, unknown>;
  return {
    ...(typeof record["message"] === "string"
      ? { message: record["message"].slice(0, 300) }
      : {}),
    ...(typeof record["code"] === "string"
      ? { code: record["code"].slice(0, 96) }
      : {}),
  };
}

export function createSduiApiClient(
  options: SduiApiClientOptions,
): SduiApiClient {
  const baseUrl = resolveBaseUrl(options.baseUrl);
  const prefix = normalizePrefix(options.apiPrefix ?? "sdui");
  const fetcher = options.fetch ?? globalThis.fetch;
  if (typeof fetcher !== "function")
    throw new TypeError("A Fetch API implementation is required.");

  const endpoint = (path: string) =>
    new URL(`${prefix}/${path}`, baseUrl).toString();

  async function request<T>(
    path: string,
    method: "GET" | "POST",
    body: unknown,
    requestOptions: SduiApiRequestOptions = {},
  ): Promise<T> {
    const resolvedHeaders =
      typeof options.headers === "function"
        ? await options.headers()
        : options.headers;
    const headers = new Headers(resolvedHeaders);
    headers.set("accept", "application/json");
    if (body !== undefined && !headers.has("content-type")) {
      headers.set("content-type", "application/json");
    }
    const response = await fetcher(endpoint(path), {
      method,
      headers,
      credentials: options.credentials ?? "same-origin",
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      ...(requestOptions.signal === undefined
        ? {}
        : { signal: requestOptions.signal }),
    });

    if (!response.ok) {
      let details: { message?: string; code?: string } = {};
      try {
        details = readErrorPayload(await response.json());
      } catch {
        // Non-JSON error bodies intentionally fall back to the HTTP status text.
      }
      throw new SduiApiError(
        details.message ?? response.statusText ?? "SDUI API request failed.",
        response.status,
        details.code,
      );
    }
    if (response.status === 204) return undefined as T;
    try {
      return (await response.json()) as T;
    } catch {
      throw new SduiApiError(
        "SDUI API returned an invalid JSON response.",
        response.status,
      );
    }
  }

  return {
    async getDocument(documentId, requestOptions) {
      assertIdentifier(documentId, "Document ID");
      const payload = await request<unknown>(
        `documents/${encodeURIComponent(documentId)}`,
        "GET",
        undefined,
        requestOptions,
      );
      let document: UiDocument;
      try {
        document = parseUiDocument(payload);
      } catch {
        throw new SduiApiError(
          "SDUI API returned an invalid UI document.",
          502,
        );
      }
      if (document.id !== documentId) {
        throw new SduiApiError(
          "SDUI API document ID does not match the requested ID.",
          502,
        );
      }
      return document;
    },
    async executeAction(actionId, actionRequest, requestOptions) {
      assertIdentifier(actionId, "Action ID");
      if (actionRequest.actionId !== actionId) {
        throw new TypeError("Action route ID must match the request actionId.");
      }
      return request(
        `actions/${encodeURIComponent(actionId)}`,
        "POST",
        actionRequest,
        requestOptions,
      );
    },
    searchLov<T = unknown>(
      input: SearchLovRequest,
      requestOptions?: SduiApiRequestOptions,
    ) {
      assertIdentifier(input.sourceId, "LOV source ID");
      return request<T>("queries/lov/search", "POST", input, requestOptions);
    },
    hydrateLovSelection<T = unknown>(
      input: HydrateLovRequest,
      requestOptions?: SduiApiRequestOptions,
    ) {
      assertIdentifier(input.sourceId, "LOV source ID");
      return request<T>("queries/lov/hydrate", "POST", input, requestOptions);
    },
    queryGrid<T = unknown>(
      input: GridQueryRequest,
      requestOptions?: SduiApiRequestOptions,
    ) {
      assertIdentifier(input.dataSourceId, "Grid data source ID");
      return request<T>("queries/grid", "POST", input, requestOptions);
    },
  };
}
