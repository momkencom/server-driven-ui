# @momken/sdui-tokens

Framework-agnostic semantic design tokens for Server-Driven UI.

## Import

```css
@import "@momken/sdui-tokens/tokens.css";
```

## Theme selection

Set `data-sdui-theme` on the document root or on a scoped application shell:

- `light`
- `dark`

If no attribute is present, the token defaults are light. The `@momken/sdui-theme` runtime resolves `system` preferences and applies the explicit attribute.

## Density

Set `data-sdui-density` on the document root or a scoped application shell:

- `compact`
- `comfortable` (default)
- `spacious`

## Multi-brand

Override `--sdui-brand-primary` and `--sdui-brand-primary-foreground` on a tenant or brand scope. Semantic tokens such as `--sdui-color-primary` reference these brand variables.

## Direction and localization

Use the native `dir="rtl"` or `dir="ltr"` attribute. Components must use CSS logical properties (for example, `margin-inline-start`) rather than left/right-specific layout rules. Font stacks include Arabic-capable system fallbacks; applications may override `--sdui-font-sans`.

## Contract

- Components consume semantic tokens, not raw palette values.
- Token names are prefixed with `--sdui-` to avoid collisions.
- Themes and brands are scoped through CSS custom properties.
- This package contains no React, DOM runtime, or JavaScript dependency.
