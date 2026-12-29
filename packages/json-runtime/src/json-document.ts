import { parseUiDocument, type UiDocument } from "@momken/sdui-core";

export type JsonDocumentInput = string | unknown;

export class SduiJsonDocumentError extends Error {
  constructor(
    message: string,
    readonly reason: "malformed-json" | "invalid-document",
    options?: ErrorOptions,
  ) {
    super(message, options);
    this.name = "SduiJsonDocumentError";
  }
}

/** Parse JSON text or a decoded JSON value and enforce the shared protocol contract. */
export function parseJsonDocument(input: JsonDocumentInput): UiDocument {
  let value: unknown = input;
  if (typeof input === "string") {
    try {
      value = JSON.parse(input);
    } catch (error) {
      throw new SduiJsonDocumentError(
        "UI document contains malformed JSON.",
        "malformed-json",
        { cause: error },
      );
    }
  }
  try {
    return parseUiDocument(value);
  } catch (error) {
    throw new SduiJsonDocumentError(
      "JSON value is not a valid SDUI document.",
      "invalid-document",
      { cause: error },
    );
  }
}

export interface JsonDocumentEntry {
  readonly id: string;
  readonly document: JsonDocumentInput;
}

export interface JsonDocumentRegistry {
  get(id: string): UiDocument | undefined;
  ids(): readonly string[];
  asProvider(): { get(id: string): Promise<UiDocument | undefined> };
}

/** Build an in-memory registry for bundled JSON documents; no server or network is required. */
export function createJsonDocumentRegistry(
  entries: readonly JsonDocumentEntry[],
): JsonDocumentRegistry {
  const documents = new Map<string, UiDocument>();
  for (const entry of entries) {
    if (!/^[A-Za-z][A-Za-z0-9_.:-]{0,95}$/.test(entry.id)) {
      throw new TypeError("JSON document IDs must be valid SDUI identifiers.");
    }
    if (documents.has(entry.id)) {
      throw new TypeError("JSON document IDs must be unique.");
    }
    const document = parseJsonDocument(entry.document);
    if (document.id !== entry.id) {
      throw new TypeError("Registry ID must match the JSON document ID.");
    }
    documents.set(entry.id, document);
  }
  const ids = Object.freeze([...documents.keys()]);
  return Object.freeze({
    get(id: string) {
      return documents.get(id);
    },
    ids() {
      return ids;
    },
    asProvider() {
      return Object.freeze({
        async get(id: string) {
          return documents.get(id);
        },
      });
    },
  });
}
