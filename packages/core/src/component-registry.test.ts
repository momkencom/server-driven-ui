import { describe, expect, it } from "vitest";
import { createComponentRegistry } from "./component-registry.js";

describe("createComponentRegistry", () => {
  it("resolves only components explicitly registered by the application", () => {
    const Page = () => null;
    const registry = createComponentRegistry({ Page });

    expect(registry.has("Page")).toBe(true);
    expect(registry.resolve("Page")).toBe(Page);
    expect(registry.has("Unknown")).toBe(false);
    expect(registry.resolve("Unknown")).toBeUndefined();
  });

  it("does not register inherited component properties", () => {
    const inherited = () => null;
    const own = () => null;
    const components = Object.assign(Object.create({ Inherited: inherited }), {
      Own: own,
    }) as Record<string, typeof own>;
    const registry = createComponentRegistry(components);

    expect(registry.ids).toEqual(["Own"]);
    expect(registry.resolve("Inherited")).toBeUndefined();
  });

  it("rejects blank or untrimmed component identifiers", () => {
    expect(() => createComponentRegistry({ "": () => null })).toThrow(
      TypeError,
    );
    expect(() => createComponentRegistry({ " Page ": () => null })).toThrow(
      TypeError,
    );
  });

  it("rejects prototype-related component identifiers", () => {
    const components = Object.defineProperty({}, "__proto__", {
      enumerable: true,
      value: () => null,
    }) as Record<string, () => null>;

    expect(() => createComponentRegistry(components)).toThrow(TypeError);
  });

  it("rejects missing component implementations", () => {
    expect(() =>
      createComponentRegistry({
        Missing: undefined as unknown as () => null,
      }),
    ).toThrow(TypeError);
  });

  it("exposes immutable registry metadata", () => {
    const registry = createComponentRegistry({ Page: () => null });

    expect(Object.isFrozen(registry)).toBe(true);
    expect(Object.isFrozen(registry.ids)).toBe(true);
  });
});
