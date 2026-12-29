import type { UiAction } from "@momken/sdui-core";
import type { FormCondition, FormField, FormSchema } from "./form-schema.js";

export type FormValues = Record<string, unknown>;
export type FormLocale = "ar" | "en";

export interface FormValidationResult {
  valid: boolean;
  values: FormValues;
  errors: Record<string, string[]>;
}

const messages = {
  en: {
    required: "This field is required.",
    invalidText: "Enter a valid text value.",
    invalidNumber: "Enter a valid number.",
    min: (value: number) => `The value must be at least ${value}.`,
    max: (value: number) => `The value must be no more than ${value}.`,
    minLength: (value: number) => `Enter at least ${value} characters.`,
    maxLength: (value: number) => `Enter no more than ${value} characters.`,
    invalidDate: "Enter a valid date in YYYY-MM-DD format.",
    invalidOption: "Choose a valid option.",
    invalidCheckbox: "This field must be checked.",
  },
  ar: {
    required: "هذا الحقل مطلوب.",
    invalidText: "أدخل نصاً صحيحاً.",
    invalidNumber: "أدخل رقماً صحيحاً.",
    min: (value: number) => `يجب ألا تقل القيمة عن ${value}.`,
    max: (value: number) => `يجب ألا تزيد القيمة عن ${value}.`,
    minLength: (value: number) => `أدخل ${value} أحرف على الأقل.`,
    maxLength: (value: number) => `أدخل ${value} أحرف كحد أقصى.`,
    invalidDate: "أدخل تاريخاً صحيحاً بصيغة YYYY-MM-DD.",
    invalidOption: "اختر قيمة صحيحة من القائمة.",
    invalidCheckbox: "يجب تحديد هذا الخيار.",
  },
} as const;

function isEmpty(value: unknown): boolean {
  if (value === undefined || value === null) return true;
  return typeof value === "string" && value.trim() === "";
}

function conditionMatches(
  condition: FormCondition,
  values: FormValues,
): boolean {
  const actual = values[condition.field];
  const expected = condition.value;

  switch (condition.operator) {
    case "equals":
      return actual === expected;
    case "notEquals":
      return actual !== expected;
    case "in": {
      const matches =
        Array.isArray(expected) && expected.some((item) => item === actual);
      return matches;
    }
    case "notIn": {
      const matches =
        Array.isArray(expected) && expected.some((item) => item === actual);
      return !matches;
    }
    case "isEmpty":
      return isEmpty(actual);
    case "isNotEmpty":
      return !isEmpty(actual);
    case "greaterThan":
      return Number(actual) > Number(expected);
    case "lessThan":
      return Number(actual) < Number(expected);
  }
}

export function getVisibleFields(
  schema: FormSchema,
  values: FormValues,
): FormField[] {
  return schema.fields.filter((field) => {
    if (!field.visibleWhen) return true;
    return conditionMatches(field.visibleWhen, values);
  });
}

export function createInitialFormValues(schema: FormSchema): FormValues {
  const values: FormValues = {};
  for (const field of schema.fields) {
    if (field.defaultValue !== undefined) {
      values[field.name] = field.defaultValue;
    }
  }
  return values;
}

function isValidIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime())) return false;
  return date.toISOString().slice(0, 10) === value;
}

export function validateForm(
  schema: FormSchema,
  input: FormValues,
  locale: FormLocale = "en",
): FormValidationResult {
  const localized = messages[locale];
  const errors: Record<string, string[]> = {};
  const normalized: FormValues = {};
  const visible = getVisibleFields(schema, input);

  const addError = (name: string, message: string) => {
    errors[name] = [...(errors[name] ?? []), message];
  };

  for (const field of visible) {
    const value = input[field.name];
    const empty = isEmpty(value);

    const required =
      field.required === true ||
      (field.requiredWhen !== undefined &&
        conditionMatches(field.requiredWhen, input));

    if (required && empty) {
      addError(field.name, localized.required);
      continue;
    }
    if (required && field.type === "checkbox" && value !== true) {
      addError(field.name, localized.invalidCheckbox);
      continue;
    }
    if (empty) continue;

    switch (field.type) {
      case "text": {
        if (typeof value !== "string") {
          addError(field.name, localized.invalidText);
          break;
        }
        if (field.minLength !== undefined && value.length < field.minLength) {
          addError(field.name, localized.minLength(field.minLength));
        }
        if (field.maxLength !== undefined && value.length > field.maxLength) {
          addError(field.name, localized.maxLength(field.maxLength));
        }
        normalized[field.name] = value;
        break;
      }
      case "number": {
        if (typeof value !== "number" && typeof value !== "string") {
          addError(field.name, localized.invalidNumber);
          break;
        }
        const parsed = Number(value);
        if (!Number.isFinite(parsed)) {
          addError(field.name, localized.invalidNumber);
          break;
        }
        if (field.min !== undefined && parsed < field.min) {
          addError(field.name, localized.min(field.min));
        }
        if (field.max !== undefined && parsed > field.max) {
          addError(field.name, localized.max(field.max));
        }
        normalized[field.name] = parsed;
        break;
      }
      case "date": {
        if (typeof value !== "string" || !isValidIsoDate(value)) {
          addError(field.name, localized.invalidDate);
          break;
        }
        normalized[field.name] = value;
        break;
      }
      case "select": {
        if (typeof value !== "string") {
          addError(field.name, localized.invalidOption);
          break;
        }
        const isAllowed = field.options.some(
          (option) => option.value === value,
        );
        if (!isAllowed) {
          addError(field.name, localized.invalidOption);
          break;
        }
        normalized[field.name] = value;
        break;
      }
      case "checkbox": {
        if (typeof value !== "boolean") {
          addError(field.name, localized.invalidCheckbox);
          break;
        }
        normalized[field.name] = value;
        break;
      }
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    values: normalized,
    errors,
  };
}

export type FormActionDispatcher<TResult = unknown> = (
  action: UiAction,
  values: FormValues,
) => TResult | Promise<TResult>;

export interface FormSubmitSuccess<TResult> {
  submitted: true;
  values: FormValues;
  result: TResult;
}

export interface FormSubmitFailure {
  submitted: false;
  values: FormValues;
  errors: Record<string, string[]>;
}

export type FormSubmitResult<TResult> =
  FormSubmitSuccess<TResult> | FormSubmitFailure;

export async function submitForm<TResult>(
  schema: FormSchema,
  values: FormValues,
  dispatch: FormActionDispatcher<TResult>,
  locale: FormLocale = "en",
): Promise<FormSubmitResult<TResult>> {
  const validation = validateForm(schema, values, locale);
  if (!validation.valid) {
    return {
      submitted: false,
      values: validation.values,
      errors: validation.errors,
    };
  }

  const result = await dispatch(schema.submitAction, validation.values);
  return { submitted: true, values: validation.values, result };
}
