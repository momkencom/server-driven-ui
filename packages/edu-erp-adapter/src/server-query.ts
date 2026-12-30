export type EduErpLocale = "ar" | "en";

export interface EduErpTenantScope {
  readonly tenantId: string;
  readonly actorId: string;
}

export interface EduErpLovSourceRegistration {
  readonly sourceId: string;
  readonly pageSize: number;
}

export interface EduErpGridColumnRegistration {
  readonly field: string;
  readonly sortable: boolean;
  readonly filterable: boolean;
  readonly type?: "text" | "number" | "date" | "boolean";
  readonly operators?: readonly (
    | "eq"
    | "contains"
    | "startsWith"
    | "endsWith"
    | "gt"
    | "gte"
    | "lt"
    | "lte"
    | "isEmpty"
    | "isNotEmpty"
  )[];
}

export interface EduErpGridRegistration {
  readonly dataSourceId: string;
  readonly rowIdField: string;
  readonly columns: readonly EduErpGridColumnRegistration[];
  readonly maxPageSize: number;
}

export interface EduErpLovOption {
  readonly value: string;
  readonly label: { readonly en: string; readonly ar: string };
  readonly description?: { readonly en: string; readonly ar: string };
  readonly disabled?: boolean;
}

export interface EduErpQueryProvider {
  searchLov(
    input: EduErpTenantScope & {
      sourceId: string;
      query: string;
      locale: EduErpLocale;
      cursor?: string;
      pageSize: number;
    },
  ): Promise<unknown>;
  hydrateLovSelection(
    input: EduErpTenantScope & {
      sourceId: string;
      values: readonly string[];
      locale: EduErpLocale;
    },
  ): Promise<unknown>;
  queryGrid(
    input: EduErpTenantScope & {
      dataSourceId: string;
      pageSize: number;
      search: string;
      cursor?: string;
      sort: readonly { field: string; direction: "asc" | "desc" }[];
      filters: readonly {
        field: string;
        operator: string;
        value?: unknown;
      }[];
    },
  ): Promise<unknown>;
}

export interface EduErpQueryServiceOptions {
  readonly provider: EduErpQueryProvider;
  /** Must come from the authenticated request context, never from the UI payload. */
  readonly scope: EduErpTenantScope;
  readonly lovSources?: readonly EduErpLovSourceRegistration[];
  readonly grids?: readonly EduErpGridRegistration[];
}

export interface SearchLovInput {
  readonly sourceId: string;
  readonly query: string;
  readonly locale: EduErpLocale;
  readonly cursor?: string;
}

export interface HydrateLovSelectionInput {
  readonly sourceId: string;
  readonly values: readonly string[];
  readonly locale: EduErpLocale;
}

export interface QueryGridInput {
  readonly dataSourceId: string;
  readonly pageSize: number;
  readonly search?: string;
  readonly cursor?: string;
  readonly sort?: readonly { field: string; direction: "asc" | "desc" }[];
  readonly filters?: readonly {
    field: string;
    operator: string;
    value?: unknown;
  }[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function assertLocale(locale: string): asserts locale is EduErpLocale {
  if (locale !== "ar" && locale !== "en") {
    throw new TypeError("Unsupported locale.");
  }
}

function assertBoundedString(
  value: string,
  name: string,
  maxLength: number,
): void {
  if (value.length > maxLength) {
    throw new RangeError(name + " exceeds the maximum length.");
  }
}

function validateOption(value: unknown): EduErpLovOption {
  if (
    !isRecord(value) ||
    typeof value["value"] !== "string" ||
    !value["value"] ||
    !isRecord(value["label"]) ||
    typeof value["label"]["en"] !== "string" ||
    typeof value["label"]["ar"] !== "string"
  ) {
    throw new TypeError("LOV provider returned an invalid option.");
  }
  if (
    value["description"] !== undefined &&
    (!isRecord(value["description"]) ||
      typeof value["description"]["en"] !== "string" ||
      typeof value["description"]["ar"] !== "string")
  ) {
    throw new TypeError("LOV provider returned an invalid description.");
  }
  if (
    value["disabled"] !== undefined &&
    typeof value["disabled"] !== "boolean"
  ) {
    throw new TypeError("LOV provider returned an invalid disabled flag.");
  }
  return value as unknown as EduErpLovOption;
}

function validateLovPage(
  value: unknown,
  pageSize: number,
): { items: EduErpLovOption[]; nextCursor?: string; hasMore: boolean } {
  if (
    !isRecord(value) ||
    !Array.isArray(value["items"]) ||
    typeof value["hasMore"] !== "boolean"
  ) {
    throw new TypeError("LOV provider returned an invalid page.");
  }
  if (value["items"].length > pageSize) {
    throw new RangeError("LOV provider exceeded the requested page size.");
  }
  const items = value["items"].map(validateOption);
  if (new Set(items.map((item) => item.value)).size !== items.length) {
    throw new TypeError("LOV provider returned duplicate option values.");
  }
  if (
    value["hasMore"] &&
    (typeof value["nextCursor"] !== "string" ||
      value["nextCursor"].length === 0 ||
      value["nextCursor"].length > 512)
  ) {
    throw new TypeError("LOV provider must return a bounded next cursor.");
  }
  if (
    value["nextCursor"] !== undefined &&
    (typeof value["nextCursor"] !== "string" ||
      value["nextCursor"].length > 512)
  ) {
    throw new TypeError("LOV provider returned an invalid cursor.");
  }
  return {
    items,
    ...(value["nextCursor"] === undefined
      ? {}
      : { nextCursor: value["nextCursor"] }),
    hasMore: value["hasMore"],
  };
}

function validateGridPage(
  value: unknown,
  pageSize: number,
  rowIdField: string,
  allowedFields: ReadonlySet<string>,
): { rows: Record<string, unknown>[]; nextCursor?: string; hasMore: boolean } {
  if (
    !isRecord(value) ||
    !Array.isArray(value["rows"]) ||
    typeof value["hasMore"] !== "boolean"
  ) {
    throw new TypeError("Grid provider returned an invalid page.");
  }
  if (value["rows"].length > pageSize) {
    throw new RangeError("Grid provider exceeded the requested page size.");
  }
  const rows = value["rows"].map((row) => {
    if (!isRecord(row)) {
      throw new TypeError("Grid provider returned an invalid row.");
    }
    if (Object.keys(row).some((field) => !allowedFields.has(field))) {
      throw new TypeError("Grid provider returned unregistered fields.");
    }
    return row;
  });
  const ids = rows.map((row) => row[rowIdField]);
  if (
    ids.some((id) => typeof id !== "string" || id.length === 0) ||
    new Set(ids).size !== ids.length
  ) {
    throw new TypeError(
      "Grid provider row identifiers must be unique and non-empty.",
    );
  }
  if (
    value["hasMore"] &&
    (typeof value["nextCursor"] !== "string" ||
      value["nextCursor"].length === 0 ||
      value["nextCursor"].length > 512)
  ) {
    throw new TypeError("Grid provider must return a bounded next cursor.");
  }
  if (
    value["nextCursor"] !== undefined &&
    (typeof value["nextCursor"] !== "string" ||
      value["nextCursor"].length > 512)
  ) {
    throw new TypeError("Grid provider returned an invalid cursor.");
  }
  return {
    rows,
    ...(value["nextCursor"] === undefined
      ? {}
      : { nextCursor: value["nextCursor"] }),
    hasMore: value["hasMore"],
  };
}

function validateGridFilter(
  filter: QueryGridInput["filters"] extends readonly (infer T)[] | undefined
    ? T
    : never,
  column: EduErpGridColumnRegistration,
): void {
  const operator = filter.operator;
  const defaultOperators =
    column.type === "number" || column.type === "date"
      ? ["eq", "gt", "gte", "lt", "lte", "isEmpty", "isNotEmpty"]
      : column.type === "boolean"
        ? ["eq", "isEmpty", "isNotEmpty"]
        : ["eq", "contains", "startsWith", "endsWith", "isEmpty", "isNotEmpty"];
  const allowed = column.operators ?? defaultOperators;
  if (!allowed.includes(operator as never)) {
    throw new TypeError(
      "Unsupported filter operator for field: " + column.field,
    );
  }
  const noValue = operator === "isEmpty" || operator === "isNotEmpty";
  if (noValue) {
    if (filter.value !== undefined)
      throw new TypeError("Empty filters cannot include a value.");
    return;
  }
  if (filter.value === undefined)
    throw new TypeError("Filter value is required.");
  if (["contains", "startsWith", "endsWith"].includes(operator)) {
    if (typeof filter.value !== "string" || filter.value.length > 200) {
      throw new TypeError("Text filter value is invalid.");
    }
  } else if (column.type === "number") {
    if (typeof filter.value !== "number" || !Number.isFinite(filter.value)) {
      throw new TypeError("Numeric filter value is invalid.");
    }
  } else if (column.type === "boolean") {
    if (typeof filter.value !== "boolean")
      throw new TypeError("Boolean filter value is invalid.");
  } else if (column.type === "date") {
    if (
      typeof filter.value !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(filter.value) ||
      Number.isNaN(Date.parse(filter.value))
    ) {
      throw new TypeError("Date filter value is invalid.");
    }
  } else if (typeof filter.value !== "string" || filter.value.length > 200) {
    throw new TypeError("Text filter value is invalid.");
  }
}

export function createEduErpQueryService(options: EduErpQueryServiceOptions) {
  const { provider, scope } = options;
  if (!scope.tenantId || !scope.actorId) {
    throw new TypeError("Authenticated tenant and actor scope are required.");
  }
  const lovSources = new Map(
    (options.lovSources ?? []).map((source) => [source.sourceId, source]),
  );
  const grids = new Map(
    (options.grids ?? []).map((grid) => [grid.dataSourceId, grid]),
  );
  if (
    lovSources.size !== (options.lovSources ?? []).length ||
    grids.size !== (options.grids ?? []).length
  ) {
    throw new TypeError("Query source registrations must be unique.");
  }

  return {
    async searchLov(input: SearchLovInput) {
      assertLocale(input.locale);
      const source = lovSources.get(input.sourceId);
      if (!source) throw new Error("Unknown LOV source: " + input.sourceId);
      assertBoundedString(input.query, "LOV query", 200);
      if (input.cursor !== undefined)
        assertBoundedString(input.cursor, "LOV cursor", 512);
      const page = await provider.searchLov({
        ...scope,
        sourceId: source.sourceId,
        query: input.query.trim(),
        locale: input.locale,
        ...(input.cursor === undefined ? {} : { cursor: input.cursor }),
        pageSize: source.pageSize,
      });
      return validateLovPage(page, source.pageSize);
    },

    async hydrateLovSelection(input: HydrateLovSelectionInput) {
      assertLocale(input.locale);
      const source = lovSources.get(input.sourceId);
      if (!source) throw new Error("Unknown LOV source: " + input.sourceId);
      if (
        input.values.length === 0 ||
        input.values.length > 100 ||
        input.values.some(
          (value) => typeof value !== "string" || !value || value.length > 256,
        ) ||
        new Set(input.values).size !== input.values.length
      ) {
        throw new TypeError("Selected LOV values must be unique and bounded.");
      }
      const result = await provider.hydrateLovSelection({
        ...scope,
        sourceId: source.sourceId,
        values: input.values,
        locale: input.locale,
      });
      if (!isRecord(result) || !Array.isArray(result["items"])) {
        throw new TypeError(
          "LOV hydration provider returned an invalid result.",
        );
      }
      const items = result["items"].map(validateOption);
      const requested = new Set(input.values);
      if (
        items.some((item) => !requested.has(item.value)) ||
        new Set(items.map((item) => item.value)).size !== items.length
      ) {
        throw new TypeError(
          "LOV hydration returned unrequested or duplicate values.",
        );
      }
      return { items };
    },

    async queryGrid(input: QueryGridInput) {
      const grid = grids.get(input.dataSourceId);
      if (!grid)
        throw new Error("Unknown grid data source: " + input.dataSourceId);
      if (
        !Number.isInteger(input.pageSize) ||
        input.pageSize < 1 ||
        input.pageSize > grid.maxPageSize
      ) {
        throw new RangeError("Unsupported grid page size.");
      }
      const search = (input.search ?? "").trim();
      assertBoundedString(search, "Grid search", 200);
      if (input.cursor !== undefined)
        assertBoundedString(input.cursor, "Grid cursor", 512);
      const columns = new Map(
        grid.columns.map((column) => [column.field, column]),
      );
      const sort = input.sort ?? [];
      if (
        sort.length > 3 ||
        new Set(sort.map((item) => item.field)).size !== sort.length
      ) {
        throw new TypeError(
          "Grid sort fields must be unique and limited to three.",
        );
      }
      for (const item of sort) {
        const column = columns.get(item.field);
        if (!column?.sortable)
          throw new TypeError("Field is not sortable: " + item.field);
        if (item.direction !== "asc" && item.direction !== "desc") {
          throw new TypeError("Invalid sort direction.");
        }
      }
      const filters = input.filters ?? [];
      if (filters.length > 20) throw new RangeError("Too many grid filters.");
      for (const filter of filters) {
        const column = columns.get(filter.field);
        if (!column?.filterable)
          throw new TypeError("Field is not filterable: " + filter.field);
        validateGridFilter(filter, column);
      }
      const result = await provider.queryGrid({
        ...scope,
        dataSourceId: grid.dataSourceId,
        pageSize: input.pageSize,
        search,
        ...(input.cursor === undefined ? {} : { cursor: input.cursor }),
        sort,
        filters,
      });
      const allowedFields = new Set([
        grid.rowIdField,
        ...grid.columns.map((column) => column.field),
      ]);
      return validateGridPage(
        result,
        input.pageSize,
        grid.rowIdField,
        allowedFields,
      );
    },
  };
}
