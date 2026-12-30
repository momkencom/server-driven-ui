# Protocol examples

These fixtures are protocol v1.0 documents intended for documentation, tests, and the future playground. They contain declarative JSON only. Component identifiers are illustrative and must be explicitly registered by each host application.

| Fixture            | Scenario                      | Direction   |
| ------------------ | ----------------------------- | ----------- |
| employee-form.json | Localized employee form       | RTL Arabic  |
| data-grid.json     | Server-driven data grid shell | LTR English |
| dashboard.json     | Dashboard shell               | RTL Arabic  |

## Validation

Load a fixture as JSON and pass the parsed value to parseUiDocument from @momken/sdui-core. The parser validates the protocol envelope and recursive node/action contracts. It does not register components, fetch records, authorize access, or execute actions.

## Component identifiers

Names such as Page, Stack, Text, TextField, and DataGrid are example registry keys, not globally built-in components. Register only trusted implementations in the consuming application.
