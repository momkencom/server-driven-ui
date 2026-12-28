export type ThemePreference = "light" | "dark" | "system";
export type ThemeMode = "light" | "dark";
export type ThemeDensity = "compact" | "comfortable" | "spacious";
export type ThemeDirection = "ltr" | "rtl";

export interface ThemeScopeConfiguration {
  readonly id: string;
  readonly modePreference?: ThemePreference;
  readonly density?: ThemeDensity;
  readonly direction?: ThemeDirection;
}

export interface ResolveThemeOptions {
  readonly preference?: ThemePreference;
  readonly systemMode?: ThemeMode;
  readonly density?: ThemeDensity;
  readonly direction?: ThemeDirection;
  readonly brand?: ThemeScopeConfiguration;
  readonly tenant?: ThemeScopeConfiguration;
}

export interface ThemeSnapshot {
  readonly mode: ThemeMode;
  readonly preference: ThemePreference;
  readonly density: ThemeDensity;
  readonly direction: ThemeDirection;
  readonly brandId?: string;
  readonly tenantId?: string;
}

export interface ThemeRootAdapter {
  setAttribute(name: string, value: string): void;
  removeAttribute(name: string): void;
}

export interface ThemeStorageAdapter {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface ThemePreferenceStore {
  load(): ThemePreference | null;
  save(preference: ThemePreference): boolean;
  clear(): boolean;
}

const PREFERENCES = new Set<ThemePreference>(["light", "dark", "system"]);
const MODES = new Set<ThemeMode>(["light", "dark"]);
const DENSITIES = new Set<ThemeDensity>([
  "compact",
  "comfortable",
  "spacious",
]);
const DIRECTIONS = new Set<ThemeDirection>(["ltr", "rtl"]);
const RESERVED_SCOPE_IDS = new Set([
  "__proto__",
  "prototype",
  "constructor",
]);

function isThemePreference(value: unknown): value is ThemePreference {
  return typeof value === "string" && PREFERENCES.has(value as ThemePreference);
}

function isThemeMode(value: unknown): value is ThemeMode {
  return typeof value === "string" && MODES.has(value as ThemeMode);
}

function isThemeDensity(value: unknown): value is ThemeDensity {
  return typeof value === "string" && DENSITIES.has(value as ThemeDensity);
}

function isThemeDirection(value: unknown): value is ThemeDirection {
  return typeof value === "string" && DIRECTIONS.has(value as ThemeDirection);
}

function assertScopeId(scope: ThemeScopeConfiguration, kind: "brand" | "tenant") {
  if (
    !/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,63}$/.test(scope.id) ||
    RESERVED_SCOPE_IDS.has(scope.id)
  ) {
    throw new TypeError(`Invalid ${kind} scope identifier.`);
  }
}

function assertPreference(value: unknown): asserts value is ThemePreference {
  if (!isThemePreference(value)) {
    throw new TypeError("Unsupported theme preference.");
  }
}

/**
 * Resolve tenant > brand > application settings. The system mode is an
 * explicit input so server rendering never reads browser-only state.
 */
export function resolveTheme(options: ResolveThemeOptions = {}): ThemeSnapshot {
  if (options.brand) assertScopeId(options.brand, "brand");
  if (options.tenant) assertScopeId(options.tenant, "tenant");

  const preference =
    options.tenant?.modePreference ??
    options.brand?.modePreference ??
    options.preference ??
    "system";
  assertPreference(preference);

  const systemMode = options.systemMode ?? "light";
  if (preference === "system" && !isThemeMode(systemMode)) {
    throw new TypeError("Unsupported system theme mode.");
  }

  const density =
    options.tenant?.density ??
    options.brand?.density ??
    options.density ??
    "comfortable";
  if (!isThemeDensity(density)) {
    throw new TypeError("Unsupported theme density.");
  }

  const direction =
    options.tenant?.direction ??
    options.brand?.direction ??
    options.direction ??
    "ltr";
  if (!isThemeDirection(direction)) {
    throw new TypeError("Unsupported theme direction.");
  }

  return {
    mode: preference === "system" ? systemMode : preference,
    preference,
    density,
    direction,
    ...(options.brand ? { brandId: options.brand.id } : {}),
    ...(options.tenant ? { tenantId: options.tenant.id } : {}),
  };
}

/** Apply only fixed, allow-listed attributes through a host-provided adapter. */
export function applyThemeSnapshot(
  target: ThemeRootAdapter,
  snapshot: ThemeSnapshot,
): void {
  if (!isThemeMode(snapshot.mode)) {
    throw new TypeError("Unsupported resolved theme mode.");
  }
  if (!isThemeDensity(snapshot.density)) {
    throw new TypeError("Unsupported theme density.");
  }
  if (!isThemeDirection(snapshot.direction)) {
    throw new TypeError("Unsupported theme direction.");
  }
  if (snapshot.brandId) {
    assertScopeId({ id: snapshot.brandId }, "brand");
  }
  if (snapshot.tenantId) {
    assertScopeId({ id: snapshot.tenantId }, "tenant");
  }

  target.setAttribute("data-sdui-theme", snapshot.mode);
  target.setAttribute("data-sdui-density", snapshot.density);
  target.setAttribute("dir", snapshot.direction);

  if (snapshot.brandId) {
    target.setAttribute("data-sdui-brand", snapshot.brandId);
  } else {
    target.removeAttribute("data-sdui-brand");
  }

  if (snapshot.tenantId) {
    target.setAttribute("data-sdui-tenant", snapshot.tenantId);
  } else {
    target.removeAttribute("data-sdui-tenant");
  }
}

/**
 * Versioned persistence over an injected storage adapter. Pass null during
 * SSR or when browser storage is unavailable; all storage failures are safe.
 */
export function createThemePreferenceStore(
  storage: ThemeStorageAdapter | null,
  key = "sdui-theme-preference",
): ThemePreferenceStore {
  return {
    load(): ThemePreference | null {
      if (!storage) return null;

      try {
        const raw = storage.getItem(key);
        if (!raw || raw.length > 128) return null;

        const value: unknown = JSON.parse(raw);
        if (
          typeof value !== "object" ||
          value === null ||
          !("version" in value) ||
          !("preference" in value) ||
          value.version !== 1 ||
          !isThemePreference(value.preference)
        ) {
          return null;
        }

        return value.preference;
      } catch {
        return null;
      }
    },

    save(preference: ThemePreference): boolean {
      if (!storage || !isThemePreference(preference)) return false;

      try {
        storage.setItem(key, JSON.stringify({ version: 1, preference }));
        return true;
      } catch {
        return false;
      }
    },

    clear(): boolean {
      if (!storage) return false;

      try {
        storage.removeItem(key);
        return true;
      } catch {
        return false;
      }
    },
  };
}
