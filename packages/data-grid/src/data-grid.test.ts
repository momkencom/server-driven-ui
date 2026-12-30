import { describe, expect, it } from "vitest";
import {
  createInitialGridQuery,
  getGridPageCount,
  getGridRowIds,
  normalizeGridQuery,
  parseDataGridSchema,
  selectVisibleRows,
  toggleRowSelection,
  validateGridResponse,
} from "./index.js";

const grid = parseDataGridSchema({
  gridVersion: "1.0",
  id: "employees",
  rowIdField: "id",
  title: { en: "Employees", ar: "الموظفون" },
  defaultPageSize: 25,
  pageSizeOptions: [10, 25, 50],
  columns: [
    {
      id: "name",
      field: "name",
      type: "text",
      label: { en: "Name", ar: "الاسم" },
      sortable: true,
      filterable: true,
    },
    {
      id: "age",
      field: "age",
      type: "number",
      label: { en: "Age", ar: "العمر" },
      sortable: true,
      filterable: true,
    },
    {
      id: "active",
      field: "active",
      type: "boolean",
      label: { en: "Active", ar: "نشط" },
      filterable: true,
    },
    {
      id: "department",
      field: "department",
      type: "select",
      label: { en: "Department", ar: "القسم" },
      filterable: true,
      options: [
        { value: "it", label: { en: "IT", ar: "تقنية المعلومات" } },
        { value: "hr", label: { en: "HR", ar: "الموارد البشرية" } },
      ],
    },
    {
      id: "internalCode",
      field: "internalCode",
      type: "text",
      label: { en: "Internal code", ar: "رمز داخلي" },
    },
  ],
});

describe("parseDataGridSchema", () => {
  it("rejects duplicate fields and invalid select options", () => {
    expect(() =>
      parseDataGridSchema({
        ...grid,
        columns: [
          ...grid.columns,
          {
            id: "other",
            field: "name",
            type: "text",
            label: { en: "Other", ar: "آخر" },
          },
        ],
      }),
    ).toThrow();
  });

  it("rejects unknown properties and unsafe field paths", () => {
    expect(() =>
      parseDataGridSchema({
        ...grid,
        unexpected: true,
      }),
    ).toThrow();
    expect(() =>
      parseDataGridSchema({
        ...grid,
        columns: [
          {
            id: "bad",
            field: "user.name",
            type: "text",
            label: { en: "Bad", ar: "خطأ" },
          },
        ],
      }),
    ).toThrow();
  });
});

describe("createInitialGridQuery", () => {
  it("starts on page one with the configured page size and empty filters", () => {
    expect(createInitialGridQuery(grid)).toEqual({
      page: 1,
      pageSize: 25,
      search: "",
      sort: [],
      filters: [],
    });
  });
});

describe("normalizeGridQuery", () => {
  it("accepts only declared sortable and filterable columns", () => {
    expect(
      normalizeGridQuery(grid, {
        page: 2,
        pageSize: 50,
        search: "Mona",
        sort: [{ field: "age", direction: "desc" }],
        filters: [{ field: "age", operator: "gte", value: 18 }],
      }),
    ).toEqual({
      page: 2,
      pageSize: 50,
      search: "Mona",
      sort: [{ field: "age", direction: "desc" }],
      filters: [{ field: "age", operator: "gte", value: 18 }],
    });
  });

  it("rejects sorting a non-sortable field and filtering a non-filterable field", () => {
    expect(() =>
      normalizeGridQuery(grid, {
        sort: [{ field: "department", direction: "asc" }],
      }),
    ).toThrow();
    expect(() =>
      normalizeGridQuery(grid, {
        filters: [{ field: "internalCode", operator: "contains", value: "mo" }],
      }),
    ).toThrow();
  });

  it("rejects select filter values outside the declared option set", () => {
    expect(() =>
      normalizeGridQuery(grid, {
        filters: [{ field: "department", operator: "eq", value: "finance" }],
      }),
    ).toThrow();
    expect(() =>
      normalizeGridQuery(grid, {
        filters: [
          { field: "department", operator: "in", value: ["it", "finance"] },
        ],
      }),
    ).toThrow();
  });

  it("rejects operators incompatible with the column type", () => {
    expect(() =>
      normalizeGridQuery(grid, {
        filters: [{ field: "age", operator: "contains", value: "3" }],
      }),
    ).toThrow();
    expect(() =>
      normalizeGridQuery(grid, {
        filters: [{ field: "active", operator: "gt", value: true }],
      }),
    ).toThrow();
  });

  it("rejects unsupported page sizes, duplicate sorts, and unknown fields", () => {
    expect(() => normalizeGridQuery(grid, { pageSize: 99 })).toThrow();
    expect(() =>
      normalizeGridQuery(grid, {
        sort: [
          { field: "age", direction: "asc" },
          { field: "age", direction: "desc" },
        ],
      }),
    ).toThrow();
    expect(() =>
      normalizeGridQuery(grid, {
        filters: [{ field: "tenantId", operator: "equals", value: "other" }],
      }),
    ).toThrow();
  });

  it("uses safe defaults when query values are omitted", () => {
    expect(normalizeGridQuery(grid, {})).toEqual(createInitialGridQuery(grid));
  });
});

describe("grid response and pagination", () => {
  it("validates rows and calculates page count", () => {
    const response = validateGridResponse({
      rows: [{ id: "employee-1", name: "Mona", age: 32, active: true }],
      total: 101,
      page: 2,
      pageSize: 25,
    });
    expect(getGridPageCount(response)).toBe(5);
  });

  it("extracts stable row identifiers using the declared row key", () => {
    const response = validateGridResponse({
      rows: [{ id: "employee-1" }, { id: "employee-2" }],
      total: 2,
      page: 1,
      pageSize: 25,
    });
    expect(getGridRowIds(grid, response)).toEqual(["employee-1", "employee-2"]);
  });

  it("rejects missing, blank, or duplicate row identifiers", () => {
    const missing = validateGridResponse({
      rows: [{ name: "Mona" }],
      total: 1,
      page: 1,
      pageSize: 25,
    });
    expect(() => getGridRowIds(grid, missing)).toThrow();
    const duplicate = validateGridResponse({
      rows: [{ id: "same" }, { id: "same" }],
      total: 2,
      page: 1,
      pageSize: 25,
    });
    expect(() => getGridRowIds(grid, duplicate)).toThrow();
    const blank = validateGridResponse({
      rows: [{ id: "   " }],
      total: 1,
      page: 1,
      pageSize: 25,
    });
    expect(() => getGridRowIds(grid, blank)).toThrow();
  });

  it("rejects pages containing more rows than the declared page size", () => {
    expect(() =>
      validateGridResponse({
        rows: [{ id: "1" }, { id: "2" }],
        total: 2,
        page: 1,
        pageSize: 1,
      }),
    ).toThrow();
  });

  it("rejects invalid totals, paging metadata, and non-JSON row values", () => {
    expect(() =>
      validateGridResponse({ rows: [], total: -1, page: 1, pageSize: 25 }),
    ).toThrow();
    expect(() =>
      validateGridResponse({
        rows: [{ callback: () => "unsafe" }],
        total: 1,
        page: 1,
        pageSize: 25,
      }),
    ).toThrow();
  });
});

describe("row selection", () => {
  it("toggles a row without mutating the original selection", () => {
    const selected = ["a"];
    expect(toggleRowSelection(selected, "b", true)).toEqual(["a", "b"]);
    expect(toggleRowSelection(selected, "a", false)).toEqual([]);
    expect(selected).toEqual(["a"]);
  });

  it("selects and deselects only the visible rows while retaining off-page selections", () => {
    expect(selectVisibleRows(["outside", "a"], ["a", "b"], true)).toEqual([
      "outside",
      "a",
      "b",
    ]);
    expect(selectVisibleRows(["outside", "a", "b"], ["a", "b"], false)).toEqual(
      ["outside"],
    );
  });
});
