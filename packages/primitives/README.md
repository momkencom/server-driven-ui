# @momken/sdui-primitives

Accessible, token-driven UI primitives for the Server-Driven UI React runtime.

## Design

This package provides semantic HTML controls and composable wrappers around
Radix UI primitives. It deliberately does not bundle React or Radix: the host
application passes its installed React `createElement` adapter and the Radix
primitive components it uses. This avoids duplicate React copies and lets the
application control compatible Radix versions.

The exported factory validates that every required Radix part is present and
returns a component catalog suitable for an application-owned SDUI registry.

## Component catalog

- **Native controls:** `Button`, `TextField`
- **Form semantics:** `FieldLabel`, `Checkbox`, `Switch`
- **Dialog:** `Dialog`, `DialogTrigger`, `DialogPortal`, `DialogOverlay`,
  `DialogContent`, `DialogTitle`, `DialogDescription`, `DialogClose`
- **Select:** `Select`, `SelectTrigger`, `SelectValue`, `SelectContent`,
  `SelectItem`
- **Dropdown menu:** root, trigger, content, item, separator
- **Tabs:** root, list, trigger, content

## Integration

Pass actual component references from the Radix packages used by your app:

```tsx
import * as Label from "@radix-ui/react-label";
import * as Checkbox from "@radix-ui/react-checkbox";
import * as Switch from "@radix-ui/react-switch";
import * as Dialog from "@radix-ui/react-dialog";
import * as Select from "@radix-ui/react-select";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import * as Tabs from "@radix-ui/react-tabs";

const primitives = createAccessiblePrimitives(reactAdapter, {
  "Label.Root": Label.Root,
  "Checkbox.Root": Checkbox.Root,
  "Switch.Root": Switch.Root,
  "Dialog.Root": Dialog.Root,
  "Dialog.Trigger": Dialog.Trigger,
  "Dialog.Portal": Dialog.Portal,
  "Dialog.Overlay": Dialog.Overlay,
  "Dialog.Content": Dialog.Content,
  "Dialog.Title": Dialog.Title,
  "Dialog.Description": Dialog.Description,
  "Dialog.Close": Dialog.Close,
  "Select.Root": Select.Root,
  "Select.Trigger": Select.Trigger,
  "Select.Value": Select.Value,
  "Select.Content": Select.Content,
  "Select.Item": Select.Item,
  "DropdownMenu.Root": DropdownMenu.Root,
  "DropdownMenu.Trigger": DropdownMenu.Trigger,
  "DropdownMenu.Content": DropdownMenu.Content,
  "DropdownMenu.Item": DropdownMenu.Item,
  "DropdownMenu.Separator": DropdownMenu.Separator,
  "Tabs.Root": Tabs.Root,
  "Tabs.List": Tabs.List,
  "Tabs.Trigger": Tabs.Trigger,
  "Tabs.Content": Tabs.Content,
});
```

Import the stylesheet once in the application entry point:

```ts
import "@momken/sdui-primitives/styles.css";
import "@momken/sdui-tokens";
```

The token package is CSS-only. Load its `tokens.css` file using the CSS path
export supported by your bundler if your app does not expose the package root.

## Accessibility and theming

- Native button and input semantics are retained.
- Button defaults to `type="button"` to avoid accidental form submission.
- Radix supplies keyboard interaction, focus management, and ARIA behavior for
  the wrapped composite controls; the host must provide meaningful labels,
  descriptions, and controlled state where applicable.
- Styles use semantic `--sdui-*` tokens and CSS logical properties, so theme,
  density, and `dir="rtl"` scopes are inherited from the host.
- Focus-visible indicators and reduced-motion behavior are token-driven.

The package does not claim WCAG certification. Integrators must test complete
flows, names/roles/values, contrast, and keyboard behavior in their application.
