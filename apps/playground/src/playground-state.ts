import type { UiDocument } from "@momken/sdui-core";
import { validateDocumentText, type DocumentValidation } from "./document.js";

export type DirectionOverride = "auto" | "ltr" | "rtl";

export type PlaygroundState =
  | {
      ok: true;
      validation: Extract<DocumentValidation, { ok: true }>;
      direction: "ltr" | "rtl";
      locale: string;
    }
  | {
      ok: false;
      validation: Extract<DocumentValidation, { ok: false }>;
      direction: undefined;
      locale: undefined;
    };

/**
 * Derive all renderable editor state from the current source and direction
 * override. Invalid input deliberately carries no document, direction, or locale.
 */
export function derivePlaygroundState(
  source: string,
  directionOverride: DirectionOverride,
): PlaygroundState {
  const validation = validateDocumentText(source);

  if (!validation.ok) {
    return {
      ok: false,
      validation,
      direction: undefined,
      locale: undefined,
    };
  }

  return {
    ok: true,
    validation,
    direction: resolvePreviewDirection(validation.document, directionOverride),
    locale: validation.document.locale,
  };
}

export function resolvePreviewDirection(
  documentValue: Pick<UiDocument, "direction">,
  override: DirectionOverride,
): "ltr" | "rtl" {
  if (override !== "auto") return override;
  return documentValue.direction === "auto" ? "ltr" : documentValue.direction;
}
