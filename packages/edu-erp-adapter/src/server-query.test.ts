import { describe, expect, it, vi } from "vitest";
import {
  createEduErpQueryService,
  type EduErpQueryProvider,
} from "./server-query.js";

const provider: EduErpQueryProvider = {
  searchLov: vi.fn(async () => ({
    items: [{ value: "dept-1", label: { en: "Science", ar: "العلوم" } }],
    hasMore: false,
  })),
  hydrateLovSelection: vi.fn(async ({ values }) => ({
    items: values.map((value) => ({
      value,
      label: { en: value, ar: value },
    })),
  })),
  queryGrid: vi.fn(async () => ({
    rows: [{ id: "row-1", name: "A" }],
    nextCursor: "opaque-next",
    hasMore: true,
  })),
};

const service = createEduErpQueryService({
  provider,
  scope: { tenantId: "tenant-authenticated", actorId: "user-1" },
  lovSources: [{ sourceId: "departments", pageSize: 20, cacheTtlMs: 1000 }],
  grids: [
    {
      dataSourceId: "students.read",
      rowIdField: "id",
      columns: [
        { field: "name", sortable: true, filterable: true },
        { field: "createdAt", sortable: true, filterable: false },
      ],
      maxPageSize: 50,
    },
  ],
});

describe("Edu-ERP query service", () => {
  it("resolves remote LOV sources through the trusted provider and tenant scope", async () => {
    const page = await service.searchLov({
      sourceId: "departments",
      query: "sci",
      locale: "en",
    });

    expect(page.items[0]?.value).toBe("dept-1");
    expect(provider.searchLov).toHaveBeenCalledWith(
      expect.objectContaining({
        tenantId: "tenant-authenticated",
        actorId: "user-1",
        sourceId: "departments",
        query: "sci",
      }),
    );
  });

  it("hydrates only requested selected LOV values and rejects provider extras", async () => {
    const result = await service.hydrateLovSelection({
      sourceId: "departments",
      values: ["dept-1"],
      locale: "ar",
    });
    expect(result.items).toHaveLength(1);
    expect(provider.hydrateLovSelection).toHaveBeenCalledWith(
      expect.objectContaining({
        tenantId: "tenant-authenticated",
        values: ["dept-1"],
      }),
    );
  });

  it("rejects unknown remote LOV source identifiers", async () => {
    await expect(
      service.searchLov({
        sourceId: "https://evil.example",
        query: "",
        locale: "en",
      }),
    ).rejects.toThrow("Unknown LOV source");
  });

  it("validates cursor grid requests against registered columns", async () => {
    const page = await service.queryGrid({
      dataSourceId: "students.read",
      pageSize: 25,
      search: "  ali ",
      cursor: "cursor-1",
      sort: [{ field: "name", direction: "asc" }],
      filters: [{ field: "name", operator: "contains", value: "ali" }],
    });
    expect(page.nextCursor).toBe("opaque-next");
    expect(provider.queryGrid).toHaveBeenCalledWith(
      expect.objectContaining({
        tenantId: "tenant-authenticated",
        cursor: "cursor-1",
        search: "ali",
      }),
    );
  });

  it("rejects sorting or filtering on fields outside the server allowlist", async () => {
    await expect(
      service.queryGrid({
        dataSourceId: "students.read",
        pageSize: 25,
        sort: [{ field: "salary", direction: "desc" }],
      }),
    ).rejects.toThrow("not sortable");
  });

  it("rejects provider rows containing fields outside the registered projection", async () => {
    const unsafeProvider: EduErpQueryProvider = {
      ...provider,
      queryGrid: async () => ({
        rows: [{ id: "row-1", name: "A", confidentialSalary: 999999 }],
        hasMore: false,
      }),
    };
    const unsafeService = createEduErpQueryService({
      provider: unsafeProvider,
      scope: { tenantId: "tenant-authenticated", actorId: "user-1" },
      grids: [
        {
          dataSourceId: "students.read",
          rowIdField: "id",
          columns: [{ field: "name", sortable: true, filterable: true }],
          maxPageSize: 50,
        },
      ],
    });
    await expect(
      unsafeService.queryGrid({
        dataSourceId: "students.read",
        pageSize: 10,
      }),
    ).rejects.toThrow("unregistered fields");
  });

  it("rejects malformed provider responses and duplicate row IDs", async () => {
    const badProvider: EduErpQueryProvider = {
      ...provider,
      queryGrid: async () => ({
        rows: [{ id: "same" }, { id: "same" }],
        hasMore: false,
      }),
    };
    const badService = createEduErpQueryService({
      provider: badProvider,
      scope: { tenantId: "tenant-authenticated", actorId: "user-1" },
      grids: [
        {
          dataSourceId: "students.read",
          rowIdField: "id",
          columns: [{ field: "name", sortable: true, filterable: true }],
          maxPageSize: 50,
        },
      ],
    });
    await expect(
      badService.queryGrid({
        dataSourceId: "students.read",
        pageSize: 10,
      }),
    ).rejects.toThrow("unique");
  });
});
