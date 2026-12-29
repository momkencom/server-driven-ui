import { parseUiDocument, type UiDocument } from "@momken/sdui-core";

export const MAX_DOCUMENT_BYTES = 256 * 1024;
export const MAX_DOCUMENT_DEPTH = 32;
export const MAX_DOCUMENT_NODES = 500;

export type DocumentValidation =
  { ok: true; document: UiDocument } | { ok: false; error: string };

function inspectInputTree(input: unknown): string | undefined {
  if (!input || typeof input !== "object" || !("root" in input))
    return undefined;

  const stack: Array<{ value: unknown; depth: number }> = [
    { value: input.root, depth: 1 },
  ];
  let count = 0;

  while (stack.length > 0) {
    const current = stack.pop();
    if (!current) continue;
    count += 1;

    if (count > MAX_DOCUMENT_NODES) {
      return `Document exceeds the ${MAX_DOCUMENT_NODES} node limit.`;
    }
    if (current.depth > MAX_DOCUMENT_DEPTH) {
      return `Document exceeds the maximum nesting depth of ${MAX_DOCUMENT_DEPTH}.`;
    }

    if (
      current.value &&
      typeof current.value === "object" &&
      "children" in current.value &&
      Array.isArray(current.value.children)
    ) {
      for (const child of current.value.children) {
        stack.push({ value: child, depth: current.depth + 1 });
      }
    }
  }

  return undefined;
}

export function validateDocumentText(source: string): DocumentValidation {
  if (new TextEncoder().encode(source).byteLength > MAX_DOCUMENT_BYTES) {
    return {
      ok: false,
      error: `Document exceeds the ${MAX_DOCUMENT_BYTES} byte limit.`,
    };
  }

  let input: unknown;
  try {
    input = JSON.parse(source) as unknown;
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Invalid JSON document.",
    };
  }

  const treeIssue = inspectInputTree(input);
  if (treeIssue) return { ok: false, error: treeIssue };

  try {
    return { ok: true, document: parseUiDocument(input) };
  } catch (error) {
    if (error && typeof error === "object" && "issues" in error) {
      const issues = (
        error as {
          issues: Array<{ path: PropertyKey[]; message: string }>;
        }
      ).issues;
      return {
        ok: false,
        error: issues
          .map(
            (issue) =>
              `${issue.path.join(".") || "document"}: ${issue.message}`,
          )
          .join("\n"),
      };
    }
    return {
      ok: false,
      error:
        error instanceof Error ? error.message : "Document validation failed.",
    };
  }
}
