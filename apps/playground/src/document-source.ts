import {
  createSduiApiClient,
  createApiDocumentSource,
} from "@momken/sdui-api-client";
import type { DocumentSource } from "@momken/sdui-core";
import {
  createJsonDocumentSource,
  type JsonDocumentRegistry,
} from "@momken/sdui-json";

export type PlaygroundSourceMode = "json" | "http";

export interface PlaygroundDocumentSourceOptions {
  readonly mode: PlaygroundSourceMode;
  readonly registry: JsonDocumentRegistry;
  readonly baseUrl?: string;
  readonly fetch?: typeof fetch;
}

/** Resolve a source using trusted Playground controls, never document payload data. */
export function createPlaygroundDocumentSource(
  options: PlaygroundDocumentSourceOptions,
): DocumentSource {
  if (options.mode === "json") {
    return createJsonDocumentSource(options.registry);
  }

  const baseUrl = options.baseUrl?.trim();
  if (!baseUrl) throw new TypeError("Enter an HTTP API base URL.");

  return createApiDocumentSource(
    createSduiApiClient({
      baseUrl,
      ...(options.fetch ? { fetch: options.fetch } : {}),
    }),
  );
}
