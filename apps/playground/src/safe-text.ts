/**
 * Write primitive values as text only. Never interpret document-provided values
 * as markup, attributes, URLs, or executable code.
 */
export function appendText(
  parent: { textContent: string | null },
  value: unknown,
): void {
  if (typeof value === "string" || typeof value === "number") {
    parent.textContent = String(value);
  }
}
