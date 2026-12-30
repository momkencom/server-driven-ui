/** Optional cancellation signal shared by document source adapters. */
export interface DocumentSourceRequestOptions {
  readonly signal?: AbortSignal;
}

/**
 * Resolves validated SDUI documents by stable ID.
 * Implementations must validate untrusted payloads before returning a document.
 */
export interface DocumentSource {
  getDocument(
    documentId: string,
    options?: DocumentSourceRequestOptions,
  ): Promise<import("./protocol.js").UiDocument>;
}

export class DocumentSourceNotFoundError extends Error {
  constructor(readonly documentId: string) {
    super(`SDUI document "${documentId}" was not found.`);
    this.name = "DocumentSourceNotFoundError";
  }
}
