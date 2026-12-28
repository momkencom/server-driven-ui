# @momken/sdui-theme

Framework-agnostic theme resolution and persistence for Server-Driven UI.

## Resolution precedence

Configuration is resolved from the most specific scope outward:

1. Tenant configuration
2. Brand configuration
3. Application/user settings
4. Defaults

The resolved snapshot contains the visual mode, density, direction, and safe
brand/tenant identifiers. Supported modes are `light`, `dark`, and
`system`; density is `compact`, `comfortable`, or `spacious`; direction
is `ltr` or `rtl`.

## SSR and hydration

`resolveTheme` is pure and receives system mode as an explicit input. If the
server has no reliable system preference, the deterministic fallback is light.
Do not read browser globals during server rendering.

`createThemePreferenceStore` accepts an injected storage adapter. Pass `null`
during SSR or when storage is unavailable. Load persisted preference after
hydration, resolve a new snapshot, and apply it to the root adapter to avoid
server/client markup disagreement.

## Applying a snapshot

The runtime writes only fixed attributes: `data-sdui-theme`,
`data-sdui-density`, `data-sdui-brand`, `data-sdui-tenant`, and `dir`.
It never accepts arbitrary attribute names or CSS strings from the server.

```ts
const snapshot = resolveTheme({
  preference: preferenceStore.load() ?? "system",
  systemMode: "dark",
  brand: { id: "momken", density: "comfortable" },
  tenant: { id: "school-01", direction: "rtl" },
});

applyThemeSnapshot(rootAdapter, snapshot);
```

## Persistence contract

Stored values use the versioned shape `{ version: 1, preference }`. Invalid,
oversized, unsupported, or inaccessible storage values are ignored safely.
The package has no React or DOM dependency; applications provide the storage
and root adapters.
