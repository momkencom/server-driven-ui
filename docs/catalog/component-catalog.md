# Accessible component catalog

This catalog documents the public surface exported by `@momken/sdui-primitives`.
The package is a React adapter factory: it does not bundle React or Radix. The
host application supplies its React `createElement` adapter and the required
Radix component references, then registers the returned components in its own
trusted SDUI registry.

## Native controls

| Export      | Semantic element / role | Supported contract                                                          |
| ----------- | ----------------------- | --------------------------------------------------------------------------- |
| `Button`    | Native `button`         | Defaults to `type="button"`; supports `variant` and `size` data attributes. |
| `TextField` | Native `input`          | Host supplies accessible name, input type, value, and change handling.      |

## Form semantics

| Export       | Radix source    | Integration notes                                                            |
| ------------ | --------------- | ---------------------------------------------------------------------------- |
| `FieldLabel` | `Label.Root`    | Associate with the corresponding control using the host's stable control ID. |
| `Checkbox`   | `Checkbox.Root` | Host controls checked state and supplies an accessible label.                |
| `Switch`     | `Switch.Root`   | Use for binary settings; provide a persistent accessible name.               |

## Dialog

| Export              | Radix source         | Responsibility                                       |
| ------------------- | -------------------- | ---------------------------------------------------- |
| `Dialog`            | `Dialog.Root`        | Owns open state; controlled or uncontrolled by host. |
| `DialogTrigger`     | `Dialog.Trigger`     | Opens the dialog.                                    |
| `DialogPortal`      | `Dialog.Portal`      | Portals dialog content.                              |
| `DialogOverlay`     | `Dialog.Overlay`     | Backdrop and modal visual layer.                     |
| `DialogContent`     | `Dialog.Content`     | Modal content and focus containment.                 |
| `DialogTitle`       | `Dialog.Title`       | Required meaningful dialog title.                    |
| `DialogDescription` | `Dialog.Description` | Optional explanatory description.                    |
| `DialogClose`       | `Dialog.Close`       | Explicit close affordance.                           |

## Select

| Export          | Radix source     | Responsibility                          |
| --------------- | ---------------- | --------------------------------------- |
| `Select`        | `Select.Root`    | Owns selected value and open state.     |
| `SelectTrigger` | `Select.Trigger` | Keyboard-accessible trigger.            |
| `SelectValue`   | `Select.Value`   | Displays selected value or placeholder. |
| `SelectContent` | `Select.Content` | Popup list container.                   |
| `SelectItem`    | `Select.Item`    | Selectable option with stable value.    |

## Dropdown menu

| Export                  | Radix source             | Responsibility                                                    |
| ----------------------- | ------------------------ | ----------------------------------------------------------------- |
| `DropdownMenu`          | `DropdownMenu.Root`      | Owns menu state.                                                  |
| `DropdownMenuTrigger`   | `DropdownMenu.Trigger`   | Opens the menu.                                                   |
| `DropdownMenuContent`   | `DropdownMenu.Content`   | Menu popup.                                                       |
| `DropdownMenuItem`      | `DropdownMenu.Item`      | Action or navigation item; host owns execution and authorization. |
| `DropdownMenuSeparator` | `DropdownMenu.Separator` | Visual grouping only.                                             |

## Tabs

| Export        | Radix source   | Responsibility                                       |
| ------------- | -------------- | ---------------------------------------------------- |
| `Tabs`        | `Tabs.Root`    | Owns selected tab state and activation mode.         |
| `TabsList`    | `Tabs.List`    | Tablist container.                                   |
| `TabsTrigger` | `Tabs.Trigger` | Selects a tab; must reference a matching content ID. |
| `TabsContent` | `Tabs.Content` | Panel associated with a trigger.                     |

## Shared styling and direction

Import `@momken/sdui-tokens/tokens.css` and
`@momken/sdui-primitives/styles.css` once in the host application. Styles use
semantic `--sdui-*` tokens and CSS logical properties. Set `dir="rtl"` or
`dir="ltr"` on the application scope; do not reverse DOM order manually.

## Runnable protocol fixture

A protocol-level composition fixture is maintained at [`examples/documents/component-catalog.json`](../../examples/documents/component-catalog.json). It covers native controls and Dialog, Select, DropdownMenu, and Tabs composition. The playground validation suite loads this fixture to catch protocol drift. It is a data fixture, not a substitute for rendered React stories or browser interaction tests.

## Story and verification matrix

Every interactive story should cover default, keyboard focus, disabled, and
validation/error states where applicable. Composite Radix stories should cover
keyboard navigation, Escape dismissal, focus return, and accessible names.
Run the same stories in LTR and RTL, at narrow and wide viewports, and with
reduced motion enabled. The primitive stylesheet suppresses nonessential motion
and retains visible focus/boundary indicators in forced-colors (high-contrast)
mode; these CSS fallbacks still require browser verification.

The catalog is documentation of the package contract, not a claim of WCAG
certification. Browser-level keyboard, screen-reader, contrast, and responsive
verification remains a separate acceptance requirement.
