# Storybook integration status

## Current state

The repository currently has a runnable Vite playground and a documented,
framework-agnostic primitive catalog at [Component catalog](../catalog/component-catalog.md).
The primitive package intentionally does not depend on React or Radix; the host
application injects those dependencies through `createAccessiblePrimitives`.

A real Storybook workspace has **not** been installed or configured yet. Do not
mark the Storybook roadmap item complete until the Storybook packages, lockfile,
stories, and CI build are committed and verified together.

## Integration requirements

1. Add a dedicated workspace app (recommended: `apps/storybook`) so Storybook
   dependencies do not leak into the framework-agnostic packages.
2. Pin compatible Storybook packages and update `pnpm-lock.yaml` using pnpm;
   CI must continue using `pnpm install --frozen-lockfile`.
3. Supply a small host-owned React/Radix adapter fixture for stories. Keep React
   and Radix out of `@momken/sdui-core` and the primitive package runtime
   dependencies.
4. Create stories for all exports listed in the component catalog, including
   composition stories for Dialog, Select, DropdownMenu, and Tabs.
5. Add RTL/LTR, light/dark, density, keyboard, disabled, and error-state
   examples. Include accessible interaction tests and a production Storybook
   build in CI.

## Why this is staged

The current workspace lockfile contains no Storybook or React/Radix packages,
and the primitives deliberately use host-injected adapters. Adding only CSF
files without a runnable, pinned Storybook host would create misleading
coverage. The documented catalog is the stable contract to use when that
isolated workspace is introduced.
