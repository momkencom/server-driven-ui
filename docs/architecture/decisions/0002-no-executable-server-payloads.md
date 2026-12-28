# ADR 0002: Server payloads are declarative data only

- Status: Accepted
- Date: 2026-12-28

## Context

Server-driven interfaces must not turn API responses into arbitrary code execution or bypass client-side component boundaries.

## Decision

UI documents may reference registered component identifiers and declarative action identifiers only. They may not contain executable JavaScript, arbitrary module imports, event-handler source, or raw HTML intended for execution.

## Consequences

- Applications control their component registry.
- The server controls data and action availability.
- The server must authorize every action and data request.
- Unknown component/action identifiers fail closed or render a configured safe fallback.
