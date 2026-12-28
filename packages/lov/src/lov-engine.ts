import type {
  LovField,
  LovLocalizedText,
  LovOption,
  LovPage,
} from "./lov-schema.js";
import { LovPageSchema } from "./lov-schema.js";

export type LovLocale = "ar" | "en";

export interface LovSelectionResult {
  valid: boolean;
  values: string[];
  reason?: "required" | "cardinality" | "unknown-option" | "duplicate";
}

type LovSelectionField = Pick<LovField, "selection"> &
  Partial<
    Pick<LovField, "required" | "minSelections" | "maxSelections">
  > & {
    options?: LovOption[];
  };

export function filterStaticOptions(
  options: LovOption[],
  query: string,
  locale: LovLocale,
): LovOption[] {
  const normalized = query.trim().toLocaleLowerCase(locale);
  if (!normalized) return options;
  return options.filter((option) => {
    const label = option.label[locale].toLocaleLowerCase(locale);
    const description =
      option.description?.[locale].toLocaleLowerCase(locale);
    return (
      label.includes(normalized) || (description?.includes(normalized) ?? false)
    );
  });
}

export function validateLovSelection(
  field: LovSelectionField,
  input: unknown,
): LovSelectionResult {
  let values: string[];
  if (field.selection === "single") {
    if (input === undefined || input === null || input === "") values = [];
    else if (typeof input === "string") values = [input];
    else return { valid: false, values: [], reason: "cardinality" };
  } else {
    if (input === undefined || input === null) values = [];
    else if (
      Array.isArray(input) &&
      input.every((value) => typeof value === "string")
    ) {
      values = input;
    } else {
      return { valid: false, values: [], reason: "cardinality" };
    }
  }

  if (new Set(values).size !== values.length) {
    return { valid: false, values, reason: "duplicate" };
  }
  if (field.required && values.length === 0) {
    return { valid: false, values, reason: "required" };
  }
  if (
    values.length < (field.minSelections ?? 0) ||
    (field.maxSelections !== undefined && values.length > field.maxSelections) ||
    (field.selection === "single" && values.length > 1)
  ) {
    return { valid: false, values, reason: "cardinality" };
  }
  if (
    field.options &&
    values.some(
      (value) => !field.options?.some((option) => option.value === value),
    )
  ) {
    return { valid: false, values, reason: "unknown-option" };
  }
  return { valid: true, values };
}

export function validateLovPage(input: unknown, maxItems = 50): LovPage {
  if (!Number.isInteger(maxItems) || maxItems < 1 || maxItems > 50) {
    throw new RangeError("maxItems must be an integer between 1 and 50.");
  }
  const page = LovPageSchema.parse(input);
  if (page.items.length > maxItems) {
    throw new RangeError("LOV page exceeds the requested item limit.");
  }
  return page;
}

export function getLovDependencyValues(
  field: Pick<LovField, "dependsOn">,
  values: Record<string, unknown>,
): { ready: boolean; parameters: Record<string, string> } {
  const parameters: Record<string, string> = {};
  for (const dependency of field.dependsOn ?? []) {
    const value = values[dependency.field];
    if (typeof value !== "string" || value.length === 0) {
      return { ready: false, parameters: {} };
    }
    parameters[dependency.parameter] = value;
  }
  return { ready: true, parameters };
}

export interface LovCacheKeyInput {
  tenantId: string;
  sourceId: string;
  locale: LovLocale;
  query?: string;
  cursor?: string;
  dependencies?: Record<string, string>;
}

export function createLovCacheKey(input: LovCacheKeyInput): string {
  if (!input.tenantId || !input.sourceId) {
    throw new Error(
      "tenantId and sourceId are required for LOV cache isolation.",
    );
  }
  const dependencies = Object.fromEntries(
    Object.entries(input.dependencies ?? {}).sort(([left], [right]) =>
      left.localeCompare(right),
    ),
  );
  return JSON.stringify({
    tenantId: input.tenantId,
    sourceId: input.sourceId,
    locale: input.locale,
    query: input.query?.trim() ?? "",
    cursor: input.cursor ?? "",
    dependencies,
  });
}

export function isCurrentLovRequest(
  requestId: string,
  currentRequestId: string,
): boolean {
  return requestId === currentRequestId;
}

export interface LovCache {
  get(key: string): Promise<LovPage | undefined> | LovPage | undefined;
  set(key: string, page: LovPage, ttlMs: number): Promise<void> | void;
}

export interface LoadLovOptionsInput extends LovCacheKeyInput {
  ttlMs: number;
  load: () => Promise<unknown>;
  cache?: LovCache;
}

export async function loadLovOptions(
  input: LoadLovOptionsInput,
): Promise<LovPage> {
  const key = createLovCacheKey(input);
  if (input.cache && input.ttlMs > 0) {
    const cached = await input.cache.get(key);
    if (cached) return validateLovPage(cached);
  }
  const page = validateLovPage(await input.load());
  if (input.cache && input.ttlMs > 0) {
    await input.cache.set(key, page, input.ttlMs);
  }
  return page;
}

export function getLovOptionLabel(
  option: LovOption,
  locale: LovLocale,
): string {
  const label: LovLocalizedText = option.label;
  return label[locale];
}
