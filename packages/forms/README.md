# @momken/sdui-forms

Framework-agnostic schema and validation engine for server-driven forms.

## Supported fields

- Text with required, minimum-length, and maximum-length constraints.
- Number with required, minimum, and maximum constraints.
- Date using strict `YYYY-MM-DD` values.
- Select with server-declared, localized options.
- Checkbox with optional required consent semantics.

Labels, descriptions, option labels, and form titles carry Arabic and English text. The host chooses the active locale when validating.

## Conditional requirements

A field may include one `requiredWhen` condition in addition to static
`required`. The condition uses the same safe, JSON-only operators as visibility.
The field becomes required only while the condition matches the current form
values; checkbox fields must be checked when dynamically required. Conditions
must reference another declared field.

## Declarative visibility

A field may include one `visibleWhen` condition. Supported operators are `equals`, `notEquals`, `in`, `notIn`, `isEmpty`, `isNotEmpty`, `greaterThan`, and `lessThan`. Conditions are data, never executable expressions. Hidden fields are excluded from validation and the normalized submit payload.

## Example

```ts
import {
  parseFormSchema,
  createInitialFormValues,
  validateForm,
  submitForm,
} from "@momken/sdui-forms";

const form = parseFormSchema(serverPayload);
const initialValues = createInitialFormValues(form);
const validation = validateForm(form, initialValues, "ar");

if (validation.valid) {
  await submitForm(form, validation.values, trustedActionDispatcher, "ar");
}
```

The dispatcher is supplied by trusted application code. The form schema contains only a declarative submit action descriptor; it cannot supply executable callbacks. The server must independently authorize the target action, tenant, record, and submitted fields.

## Security and scope

- Parse every remote form schema at the trust boundary.
- Field ids and names are constrained; duplicate names and unresolved visibility or requiredWhen references are rejected.
- Only JSON-compatible defaults and condition values are accepted.
- No HTML, JavaScript, dynamic imports, arbitrary regular expressions, or server-provided handlers are supported.
- This package does not render controls or own React state. A UI adapter can map the validated field definitions to the host application's trusted component registry.
- Client-side validation is for usability, not authorization. Server-side validation and authorization remain mandatory.
