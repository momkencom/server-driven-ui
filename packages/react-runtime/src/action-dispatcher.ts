import type { UiAction } from "@momken/sdui-core";

export interface ActionDispatchContext {
  readonly documentId: string;
  readonly nodeId: string;
  readonly locale: string;
}

export type ActionHandler = (
  action: UiAction,
  context: ActionDispatchContext,
) => void | Promise<void>;

export type ActionHandlerMap = Partial<
  Record<UiAction["type"], ActionHandler>
>;

export type ActionDispatcher = (
  action: UiAction,
  context: ActionDispatchContext,
) => Promise<void>;

const ACTION_TYPES = new Set<UiAction["type"]>([
  "submit",
  "navigate",
  "refresh",
  "invoke",
]);

const RESERVED_TARGETS = new Set([
  "__proto__",
  "prototype",
  "constructor",
]);

/**
 * Create a closed allow-list of action target/type pairs owned by the app.
 * Server action descriptors select an entry; they never provide a function.
 */
export function createActionDispatcher(
  handlers: Readonly<Record<string, ActionHandlerMap>>,
): ActionDispatcher {
  const allowList = new Map<string, Map<UiAction["type"], ActionHandler>>();

  for (const [target, targetHandlers] of Object.entries(handlers)) {
    if (
      target.length === 0 ||
      target.trim() !== target ||
      RESERVED_TARGETS.has(target)
    ) {
      throw new TypeError("Action targets must be safe, trimmed identifiers.");
    }

    const registered = new Map<UiAction["type"], ActionHandler>();

    for (const [type, handler] of Object.entries(targetHandlers)) {
      if (!ACTION_TYPES.has(type as UiAction["type"])) {
        throw new TypeError(`Unsupported action type: ${type}`);
      }

      if (typeof handler !== "function") {
        throw new TypeError(
          `Action handler must be a function: ${target} / ${type}`,
        );
      }

      registered.set(type as UiAction["type"], handler);
    }

    if (registered.size === 0) {
      throw new TypeError(`Action target has no allowed handlers: ${target}`);
    }

    allowList.set(target, registered);
  }

  return async (action, context) => {
    if (!action.target) {
      throw new TypeError("Action target is required.");
    }

    const handler = allowList.get(action.target)?.get(action.type);

    if (!handler) {
      throw new Error(
        `Action is not allow-listed: ${action.type} -> ${action.target}`,
      );
    }

    await handler(action, context);
  };
}
