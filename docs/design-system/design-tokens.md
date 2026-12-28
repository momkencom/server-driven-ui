# Design Tokens — Initial Contract

## Principles

1. Components consume semantic tokens, never raw palette values.
2. Tokens are CSS custom properties prefixed with `--sdui-`.
3. Theme, density, and brand are scoped so an embedded application can differ from its host.
4. Layouts use CSS logical properties and native `dir` attributes for RTL/LTR.
5. Reduced-motion preferences are respected by the token layer.

## Token groups

| Group          | Examples                                                                              |
| -------------- | ------------------------------------------------------------------------------------- |
| Semantic color  | canvas, surface, text, border, primary, success, warning, danger, info, focus ring     |
| Palette        | neutral 50–900, white, black                                                         |
| Typography     | font families, font sizes, line heights                                               |
| Spacing        | 0, 1, 2, 3, 4, 5, 6, 8, 10, 12, 16                                                   |
| Shape          | sm, md, lg, xl, full                                                                  |
| Elevation      | shadow sm, md, lg                                                                     |
| Interaction    | control heights, motion durations, easing                                            |
| Layering       | dropdown, sticky, overlay, modal, toast                                               |

## Theme contract

- Light is the baseline.
- Dark is selected with `data-sdui-theme="dark"`.
- Explicit light can be selected with `data-sdui-theme="light"`.
- The future theme engine will resolve system preference and persist user selection.
- A tenant can override brand variables within its own application root.

## Density contract

- `compact`: dense data-entry and operations screens.
- `comfortable`: default for general enterprise workflows.
- `spacious`: dashboards and low-density experiences.

## RTL/LTR contract

The token layer does not encode direction-specific spacing. Component authors must use `margin-inline`, `padding-inline`, `inset-inline`, `border-inline`, and logical alignment. The default font stack includes Arabic-capable system fallbacks; products may supply a licensed font.

## Accessibility contract

The token set provides a visible focus-ring color and reduced-motion overrides. Component-level accessibility still requires semantic HTML, keyboard behavior, accessible names, contrast validation, and WCAG 2.2 AA testing. Token definitions alone do not establish conformance.
