import {
  DocumentSourceNotFoundError,
  type DocumentSource,
  type DocumentSourceRequestOptions,
} from "@momken/sdui-core";
import type { JsonDocumentRegistry } from "./json-document.js";

/** Adapt a validated in-memory JSON registry to the shared async document source contract. */
export function createJsonDocumentSource(
  registry: JsonDocumentRegistry,
): DocumentSource {
  return Object.freeze({
    async getDocument(
      documentId: string,
      _options?: DocumentSourceRequestOptions,
    ) {
      const document = registry.get(documentId);
      if (!document) throw new DocumentSourceNotFoundError(documentId);
      return document;
    },
  });
}
