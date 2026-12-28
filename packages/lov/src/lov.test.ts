import { describe, expect, it } from "vitest";
import {
  createLovCacheKey,
  filterStaticOptions,
  isCurrentLovRequest,
  parseLovField,
  validateLovPage,
  validateLovSelection,
} from "./index.js";

const localized = { en: "Employees", ar: "الموظفون" };

describe("LOV schema", () => {
  it("accepts a static single-select field", () => {
    expect(
      parseLovField({
        lovVersion: "1.0",
        id: "employee",
        label: localized,
        selection: "single",
        source: {
          kind: "static",
          options: [{ value: "e-1", label: { en: "Mona", ar: "منى" } }],
        },
      }).id,
    ).toBe("employee");
  });

  it("rejects duplicate static option values", () => {
    expect(() =>
      parseLovField({
        lovVersion: "1.0",
        id: "branch",
        label: localized,
        selection: "single",
        source: {
          kind: "static",
          options: [
            { value: "sanaa", label: localized },
            { value: "sanaa", label: localized },
          ],
        },
      }),
    ).toThrow();
  });

  it("rejects unsafe remote source identifiers", () => {
    expect(() =>
      parseLovField({
        lovVersion: "1.0",
        id: "supplier",
        label: localized,
        selection: "single",
        source: { kind: "remote", sourceId: "https://example.com/api" },
      }),
    ).toThrow();
  });

  it("requires dependency fields to be unique", () => {
    expect(() =>
      parseLovField({
        lovVersion: "1.0",
        id: "asset",
        label: localized,
        selection: "single",
        source: { kind: "remote", sourceId: "assets" },
        dependsOn: [
          { field: "branchId", parameter: "branch" },
          { field: "branchId", parameter: "branchAgain" },
        ],
      }),
    ).toThrow();
  });
});

describe("LOV engine", () => {
  const options = [
    { value: "a", label: { en: "Alpha", ar: "ألفا" } },
    { value: "b", label: { en: "Beta", ar: "بيتا" } },
  ];

  it("filters static options using the selected locale", () => {
    expect(filterStaticOptions(options, "ألفا", "ar")).toHaveLength(1);
  });

  it("validates single selection cardinality and membership", () => {
    expect(
      validateLovSelection(
        { selection: "single", options },
        "a",
      ),
    ).toEqual({ valid: true, values: ["a"] });
    expect(
      validateLovSelection(
        { selection: "single", options },
        ["a", "b"],
      ).valid,
    ).toBe(false);
  });

  it("validates multi selection and rejects unknown values", () => {
    expect(
      validateLovSelection(
        { selection: "multiple", options },
        ["a", "b"],
      ).valid,
    ).toBe(true);
    expect(
      validateLovSelection(
        { selection: "multiple", options },
        ["missing"],
      ).valid,
    ).toBe(false);
  });

  it("enforces required and maximum selection constraints", () => {
    expect(
      validateLovSelection(
        { selection: "multiple", required: true, maxSelections: 1, options },
        [],
      ).valid,
    ).toBe(false);
    expect(
      validateLovSelection(
        { selection: "multiple", maxSelections: 1, options },
        ["a", "b"],
      ).valid,
    ).toBe(false);
  });

  it(
    "validates remote pages and rejects duplicate option values",
    () => {
      expect(
        validateLovPage({
          items: [{ value: "a", label: localized }],
          hasMore: false,
        }).items,
      ).toHaveLength(1);
      expect(() =>
        validateLovPage({
          items: [
            { value: "a", label: localized },
            { value: "a", label: localized },
          ],
          hasMore: true,
        }),
      ).toThrow();
    },
  );

  it("rejects oversized remote pages", () => {
    expect(() =>
      validateLovPage(
        {
          items: Array.from({ length: 51 }, (_, index) => ({
            value: String(index),
            label: localized,
          })),
          hasMore: false,
        },
        50,
      ),
    ).toThrow();
  });

  it(
    "creates stable cache keys independent of dependency insertion order",
    () => {
      const common = {
        tenantId: "tenant-a",
        sourceId: "branches",
        locale: "ar" as const,
      };
      expect(
        createLovCacheKey({
          ...common,
          dependencies: { city: "sanaa", country: "ye" },
        }),
      ).toBe(
        createLovCacheKey({
          ...common,
          dependencies: { country: "ye", city: "sanaa" },
        }),
      );
    },
  );

  it("isolates cached values by tenant and query", () => {
    const base = { sourceId: "employees", locale: "en" as const };
    expect(
      createLovCacheKey({ ...base, tenantId: "a", query: "mon" }),
    ).not.toBe(
      createLovCacheKey({ ...base, tenantId: "b", query: "mon" }),
    );
    expect(
      createLovCacheKey({ ...base, tenantId: "a", query: "mon" }),
    ).not.toBe(
      createLovCacheKey({ ...base, tenantId: "a", query: "ali" }),
    );
  });

  it("ignores stale request completions", () => {
    expect(isCurrentLovRequest("request-2", "request-2")).toBe(true);
    expect(isCurrentLovRequest("request-1", "request-2")).toBe(false);
  });
});
