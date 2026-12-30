import type {
  DocumentSource,
  DocumentSourceRequestOptions,
} from "@momken/sdui-core";
import type { SduiApiClient } from "./client.js";

/** Adapt the validated HTTP API client to the shared document source contract. */
export function createApiDocumentSource(
  client: Pick<SduiApiClient, "getDocument">,
): DocumentSource {
  return Object.freeze({
    getDocument(
      documentId: string,
      options?: DocumentSourceRequestOptions,
    ) {
      return client.getDocument(documentId, options);
    },
  });
}
