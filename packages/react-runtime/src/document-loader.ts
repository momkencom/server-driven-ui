import type {
  DocumentSource,
  DocumentSourceRequestOptions,
  UiDocument,
} from "@momken/sdui-core";

/**
 * Connect an async source to the existing synchronous renderer.
 * The returned function resolves the document, then invokes the same render path
 * used for directly supplied UiDocument values.
 */
export function createReactDocumentLoader<TElement>(
  source: DocumentSource,
  render: (document: UiDocument) => TElement,
): (
  documentId: string,
  options?: DocumentSourceRequestOptions,
) => Promise<TElement> {
  return async (documentId, options) => {
    const document = await source.getDocument(documentId, options);
    return render(document);
  };
}
