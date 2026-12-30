import type {
  DataGrid,
  GridFilter,
  GridQuery,
  GridResponse,
} from "./data-grid-schema.js";
import { GridQuerySchema } from "./data-grid-schema.js";

const textOperators = new Set([
  "eq",
  "contains",
  "startsWith",
  "endsWith",
  "isEmpty",
  "isNotEmpty",
]);
const numericOperators = new Set([
  "eq",
  "gt",
  "gte",
  "lt",
  "lte",
  "isEmpty",
  "isNotEmpty",
]);
const booleanOperators = new Set(["eq", "isEmpty", "isNotEmpty"]);
const selectOperators = new Set(["eq", "in", "isEmpty", "isNotEmpty"]);

function operatorsFor(type: DataGrid["columns"][number]["type"]): Set<string> {
  switch (type) {
    case "text":
      return textOperators;
    case "number":
    case "date":
      return numericOperators;
    case "boolean":
      return booleanOperators;
    case "select":
      return selectOperators;
  }
}

function isIsoDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value))
    return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return (
    !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
  );
}

function isValueCompatible(
  type: DataGrid["columns"][number]["type"],
  operator: GridFilter["operator"],
  value: unknown,
): boolean {
  if (operator === "isEmpty" || operator === "isNotEmpty")
    return value === undefined;
  if (operator === "in") {
    if (!Array.isArray(value) || value.length === 0 || value.length > 100)
      return false;
    return value.every((item) => isScalarCompatible(type, item));
  }
  if (
    operator === "contains" ||
    operator === "startsWith" ||
    operator === "endsWith"
  ) {
    return typeof value === "string" && value.length <= 200;
  }
  return isScalarCompatible(type, value);
}

function isScalarCompatible(
  type: DataGrid["columns"][number]["type"],
  value: unknown,
): boolean {
  switch (type) {
    case "text":
    case "select":
      return typeof value === "string" && value.length <= 200;
    case "number":
      return typeof value === "number" && Number.isFinite(value);
    case "date":
      return isIsoDate(value);
    case "boolean":
      return typeof value === "boolean";
  }
}

export function createInitialGridQuery(grid: DataGrid): GridQuery {
  return {
    page: 1,
    pageSize: grid.defaultPageSize,
    search: "",
    sort: [],
    filters: [],
  };
}

/**
 * Validates client query intent against the server-provided grid contract.
 * The server must independently re-authorize every field and operation.
 */
export function normalizeGridQuery(grid: DataGrid, input: unknown): GridQuery {
  const query = GridQuerySchema.parse({
    page: 1,
    search: "",
    sort: [],
    filters: [],
    ...(typeof input === "object" && input !== null && !Array.isArray(input)
      ? input
      : {}),
    pageSize:
      typeof input === "object" &&
      input !== null &&
      !Array.isArray(input) &&
      "pageSize" in input
        ? input.pageSize
        : grid.defaultPageSize,
  });

  if (!grid.pageSizeOptions.includes(query.pageSize)) {
    throw new Error("Unsupported page size.");
  }

  const columns = new Map(grid.columns.map((column) => [column.field, column]));
  const sortedFields = new Set<string>();
  for (const sort of query.sort) {
    const column = columns.get(sort.field);
    if (!column?.sortable)
      throw new Error(`Column is not sortable: ${sort.field}`);
    if (sortedFields.has(sort.field))
      throw new Error(`Duplicate sort field: ${sort.field}`);
    sortedFields.add(sort.field);
  }

  for (const filter of query.filters) {
    const column = columns.get(filter.field);
    if (!column?.filterable)
      throw new Error(`Column is not filterable: ${filter.field}`);
    if (!operatorsFor(column.type).has(filter.operator)) {
      throw new Error(
        `Unsupported filter operator for column: ${filter.field}`,
      );
    }
    if (!isValueCompatible(column.type, filter.operator, filter.value)) {
      throw new Error(`Invalid filter value for column: ${filter.field}`);
    }
    if (
      column.type === "select" &&
      filter.operator === "eq" &&
      !column.options?.some((option) => option.value === filter.value)
    ) {
      throw new Error(`Unknown select option for column: ${filter.field}`);
    }
    if (
      column.type === "select" &&
      filter.operator === "in" &&
      (filter.value as unknown[]).some(
        (value) => !column.options?.some((option) => option.value === value),
      )
    ) {
      throw new Error(`Unknown select option for column: ${filter.field}`);
    }
  }

  return { ...query, search: query.search.trim() };
}

export function getGridPageCount(response: GridResponse): number {
  return Math.ceil(response.total / response.pageSize);
}

export function getGridRowIds(
  grid: DataGrid,
  response: GridResponse,
): string[] {
  const ids = response.rows.map((row) => row[grid.rowIdField]);
  if (
    ids.some((id) => typeof id !== "string" || id.trim().length === 0) ||
    new Set(ids).size !== ids.length
  ) {
    throw new Error(
      "Grid response must contain unique, non-empty string row identifiers.",
    );
  }
  return ids as string[];
}

export function toggleRowSelection(
  selectedIds: readonly string[],
  rowId: string,
  selected?: boolean,
): string[] {
  if (!rowId.trim()) throw new Error("Row id must not be empty.");
  const unique = [...new Set(selectedIds)];
  const exists = unique.includes(rowId);
  const shouldSelect = selected ?? !exists;
  if (shouldSelect && !exists) unique.push(rowId);
  if (!shouldSelect && exists) return unique.filter((id) => id !== rowId);
  return unique;
}

export function selectVisibleRows(
  selectedIds: readonly string[],
  visibleRowIds: readonly string[],
  selected: boolean,
): string[] {
  const visible = new Set(visibleRowIds);
  if (visible.size !== visibleRowIds.length || visible.has("")) {
    throw new Error("Visible row ids must be unique and non-empty.");
  }
  const current = [...new Set(selectedIds)];
  if (selected) return [...new Set([...current, ...visibleRowIds])];
  return current.filter((id) => !visible.has(id));
}
