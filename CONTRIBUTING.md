# Contributing

## Engineering rules

1. TypeScript strict mode is mandatory for production packages.
2. Core protocol packages must not depend on React, the DOM, or a server framework.
3. Add or update tests before implementing behavior (red-green-refactor).
4. Validate all untrusted protocol input at runtime.
5. Never execute server-provided code or resolve arbitrary module names from payloads.
6. Preserve accessibility, keyboard support, RTL/LTR, and responsive behavior.
7. Prefer small, composable packages with explicit public APIs.
8. Document architectural decisions that affect protocol compatibility or package boundaries.

## Pull requests

- Use Conventional Commits.
- Include tests and documentation for behavior changes.
- Explain protocol compatibility impact.
- Confirm typecheck, tests, lint, and build locally or in CI.
- Do not merge while required CI checks are failing.

## Branching

Use short-lived feature branches and pull requests into `main`. Do not force-push shared branches.
