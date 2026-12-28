# ADR 0001: Keep the UI protocol framework-agnostic

- Status: Accepted
- Date: 2026-12-28

## Context

The framework must be reusable across products and must not couple server contracts to a single frontend library. React is the first runtime target, but the protocol should be portable.

## Decision

Define protocol types, schemas, parsing, and compatibility rules in `@momken/sdui-core` using TypeScript and Zod. Core must not import React, browser APIs, or backend framework packages.

## Consequences

- React renderer is a separate adapter.
- Other runtimes can implement the same protocol later.
- Protocol compatibility can be tested without a browser.
- Runtime validation is mandatory at network boundaries.
