const RESERVED_COMPONENT_IDS = new Set([
  "__proto__",
  "constructor",
  "prototype",
]);

/**
 * An immutable, application-owned allow-list of renderable components.
 *
 * The server may request a component by identifier, but it cannot add entries
 * to this registry or provide executable component implementations.
 */
export interface ComponentRegistry<TComponent> {
  readonly ids: readonly string[];
  has(componentId: string): boolean;
  resolve(componentId: string): TComponent | undefined;
}

/**
 * Create a registry from trusted application code.
 *
 * Only own enumerable properties are registered. Prototype-related names,
 * blank identifiers, and nullish component implementations are rejected.
 */
export function createComponentRegistry<TComponent>(
  components: Readonly<Record<string, TComponent>>,
): ComponentRegistry<TComponent> {
  const entries = new Map<string, TComponent>();

  for (const [componentId, component] of Object.entries(components)) {
    if (componentId.length === 0 || componentId.trim() !== componentId) {
      throw new TypeError(
        "Component identifiers must be non-empty and trimmed.",
      );
    }

    if (RESERVED_COMPONENT_IDS.has(componentId)) {
      throw new TypeError(`Reserved component identifier: ${componentId}`);
    }

    if (component === undefined || component === null) {
      throw new TypeError(
        `Component implementation is missing: ${componentId}`,
      );
    }

    entries.set(componentId, component);
  }

  const ids = Object.freeze(Array.from(entries.keys()));

  return Object.freeze({
    ids,
    has: (componentId: string) => entries.has(componentId),
    resolve: (componentId: string) => entries.get(componentId),
  });
}
