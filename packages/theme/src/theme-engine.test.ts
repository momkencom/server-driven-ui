import { describe, expect, it, vi } from "vitest";
import {
  applyThemeSnapshot,
  createThemePreferenceStore,
  resolveTheme,
} from "./theme-engine.js";

describe("resolveTheme", () => {
  it("resolves system preference from the supplied system mode", () => {
    expect(resolveTheme({ preference: "system", systemMode: "dark" })).toEqual({
      mode: "dark",
      preference: "system",
      density: "comfortable",
      direction: "ltr",
    });
  });

  it("applies tenant settings over brand and application defaults", () => {
    expect(
      resolveTheme({
        preference: "light",
        systemMode: "light",
        density: "compact",
        direction: "rtl",
        brand: {
          id: "momken",
          modePreference: "light",
          density: "comfortable",
          direction: "rtl",
        },
        tenant: {
          id: "school-01",
          modePreference: "dark",
          density: "spacious",
          direction: "ltr",
        },
      }),
    ).toEqual({
      mode: "dark",
      preference: "dark",
      density: "spacious",
      direction: "ltr",
      brandId: "momken",
      tenantId: "school-01",
    });
  });

  it("uses brand defaults when tenant settings are absent", () => {
    expect(
      resolveTheme({
        preference: "system",
        systemMode: "dark",
        brand: { id: "momken", modePreference: "light", density: "compact" },
      }),
    ).toEqual({
      mode: "light",
      preference: "light",
      density: "compact",
      direction: "ltr",
      brandId: "momken",
    });
  });

  it("rejects unsafe brand and tenant scope identifiers", () => {
    expect(() => resolveTheme({ brand: { id: "__proto__" } })).toThrow(
      "Invalid brand scope identifier",
    );
    expect(() => resolveTheme({ tenant: { id: "unsafe scope" } })).toThrow(
      "Invalid tenant scope identifier",
    );
  });

  it("rejects unsupported runtime preference and density values", () => {
    expect(() => resolveTheme({ preference: "auto" as never })).toThrow(
      "Unsupported theme preference",
    );
    expect(() => resolveTheme({ density: "dense" as never })).toThrow(
      "Unsupported theme density",
    );
  });
});

describe("applyThemeSnapshot", () => {
  it("applies theme attributes and clears stale optional scopes", () => {
    const attributes = new Map<string, string>([
      ["data-sdui-brand", "old-brand"],
      ["data-sdui-tenant", "old-tenant"],
    ]);
    const target = {
      setAttribute: (name: string, value: string) =>
        attributes.set(name, value),
      removeAttribute: (name: string) => attributes.delete(name),
    };

    applyThemeSnapshot(target, {
      mode: "dark",
      preference: "dark",
      density: "compact",
      direction: "rtl",
    });

    expect(Object.fromEntries(attributes)).toEqual({
      "data-sdui-theme": "dark",
      "data-sdui-density": "compact",
      dir: "rtl",
    });
  });
});

describe("createThemePreferenceStore", () => {
  it("saves and loads a versioned preference", () => {
    const values = new Map<string, string>();
    const storage = {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
      removeItem: (key: string) => values.delete(key),
    };
    const store = createThemePreferenceStore(storage);

    expect(store.save("dark")).toBe(true);
    expect(store.load()).toBe("dark");
    expect(JSON.parse(values.get("sdui-theme-preference") ?? "{}")).toEqual({
      version: 1,
      preference: "dark",
    });
  });

  it("ignores malformed and unsupported persisted values", () => {
    const values = new Map<string, string>([
      ["theme", '{"version":2,"preference":"dark"}'],
    ]);
    const store = createThemePreferenceStore(
      {
        getItem: (key) => values.get(key) ?? null,
        setItem: (key, value) => values.set(key, value),
        removeItem: (key) => values.delete(key),
      },
      "theme",
    );

    expect(store.load()).toBeNull();
    values.set("theme", "not-json");
    expect(store.load()).toBeNull();
  });

  it("fails safely when storage is unavailable or throws", () => {
    const unavailable = createThemePreferenceStore(null);
    expect(unavailable.load()).toBeNull();
    expect(unavailable.save("dark")).toBe(false);
    expect(unavailable.clear()).toBe(false);

    const throwing = createThemePreferenceStore({
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("blocked");
      },
      removeItem: () => {
        throw new Error("blocked");
      },
    });
    expect(throwing.load()).toBeNull();
    expect(throwing.save("light")).toBe(false);
    expect(throwing.clear()).toBe(false);
  });

  it("clears a saved preference through the injected storage adapter", () => {
    const removeItem = vi.fn();
    const store = createThemePreferenceStore({
      getItem: () => null,
      setItem: () => undefined,
      removeItem,
    });

    expect(store.clear()).toBe(true);
    expect(removeItem).toHaveBeenCalledWith("sdui-theme-preference");
  });
});
