import { parseUiDocument, type UiDocument, type UiNode } from "@momken/sdui-core";

export const MAX_DOCUMENT_BYTES = 256 * 1024;
export const MAX_DOCUMENT_DEPTH = 32;
export const MAX_DOCUMENT_NODES = 500;

export type DocumentValidation =
  | { ok: true; document: UiDocument }
  | { ok: false; error: string };

function inspectTree(root: UiNode): string | undefined {
  let count = 0;

  const visit = (node: UiNode, depth: number): string | undefined => {
    count += 1;
    if (count > MAX_DOCUMENT_NODES) {
      return `Document exceeds the ${MAX_DOCUMENT_NODES} node limit.`;
    }
    if (depth > MAX_DOCUMENT_DEPTH) {
      return `Document exceeds the maximum nesting depth of ${MAX_DOCUMENT_DEPTH}.`;
    }

    for (const child of node.children ?? []) {
      const issue = visit(child, depth + 1);
      if (issue) return issue;
    }
    return undefined;
  };

  return visit(root, 1);
}

export function validateDocumentText(source: string): DocumentValidation {
  if (new TextEncoder().encode(source).byteLength > MAX_DOCUMENT_BYTES) {
    return { ok: false, error: `Document exceeds the ${MAX_DOCUMENT_BYTES} byte limit.` };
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

  try {
    const document = parseUiDocument(input);
    const treeIssue = inspectTree(document.root);
    if (treeIssue) return { ok: false, error: treeIssue };
    return { ok: true, document };
  } catch (error) {
    if (error && typeof error === "object" && "issues" in error) {
      const issues = (error as { issues: Array<{ path: PropertyKey[]; message: string }> }).issues;
      return {
        ok: false,
        error: issues
          .map((issue) => `${issue.path.join(".") || "document"}: ${issue.message}`)
          .join("\n"),
      };
    }
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Document validation failed.",
    };
  }
}
