import { describe, expect, it, vi } from "vitest";
import {
  DashboardDefinitionSchema,
  LayoutPreferencesSchema,
  parseDashboardDefinition,
  parseLayoutDocument,
  reorderWidgetIds,
  loadLayoutPreferences,
  saveLayoutPreferences,
} from "./index.js";

const label = { en: "Overview", ar: "نظرة عامة" };

const dashboard = {
  dashboardVersion: "1.0",
  id: "asset-dashboard",
  breakpoints: [
    { name: "sm", minWidth: 0, columns: 4 },
    { name: "md", minWidth: 768, columns: 8 },
    { name: "lg", minWidth: 1200, columns: 12 },
  ],
  widgets: [
    { id: "asset-count", type: "metric", title: label },
    { id: "asset-chart", type: "chart", title: label },
    { id: "asset-alerts", type: "alerts", title: label },
  ],
  layout: {
    type: "grid",
    id: "dashboard-grid",
    columns: 12,
    gap: 4,
    responsive: [
      { breakpoint: "sm", columns: 1 },
      { breakpoint: "md", columns: 2 },
      { breakpoint: "lg", columns: 3 },
    ],
    children: [
      {
        node: { type: "widget", id: "count-node", widgetId: "asset-count" },
        colSpan: 1,
      },
      {
        node: { type: "widget", id: "chart-node", widgetId: "asset-chart" },
        colSpan: 2,
      },
      {
        node: { type: "widget", id: "alerts-node", widgetId: "asset-alerts" },
        colSpan: 1,
      },
    ],
  },
};

describe("layout document contracts", () => {
  it("parses nested tabs, master-detail, stacks, and regions", () => {
    const parsed = parseLayoutDocument({
      layoutVersion: "1.0",
      id: "asset-detail",
      direction: "rtl",
      root: {
        type: "tabs",
        id: "asset-tabs",
        activeTabId: "summary",
        tabs: [
          {
            id: "summary",
            label,
            content: {
              type: "master-detail",
              id: "asset-master-detail",
              orientation: "inline",
              master: { type: "region", id: "asset-list", children: [] },
              detail: {
                type: "stack",
                id: "asset-detail-stack",
                children: [{ type: "region", id: "asset-form", children: [] }],
              },
              masterBasis: 35,
            },
          },
        ],
      },
    });

    expect(parsed.direction).toBe("rtl");
    expect(parsed.root.type).toBe("tabs");
  });

  it("rejects duplicate node identifiers and invalid active tabs", () => {
    expect(() =>
      parseLayoutDocument({
        layoutVersion: "1.0",
        id: "bad-layout",
        root: {
          type: "stack",
          id: "same",
          children: [{ type: "region", id: "same", children: [] }],
        },
      }),
    ).toThrow();

    expect(() =>
      parseLayoutDocument({
        layoutVersion: "1.0",
        id: "bad-tabs",
        root: {
          type: "tabs",
          id: "tabs",
          activeTabId: "missing",
          tabs: [
            {
              id: "overview",
              label,
              content: { type: "region", id: "body", children: [] },
            },
          ],
        },
      }),
    ).toThrow();
  });

  it("rejects unsafe identifiers and executable or styling payloads", () => {
    expect(() =>
      parseLayoutDocument({
        layoutVersion: "1.0",
        id: "../escape",
        root: { type: "region", id: "root", children: [] },
      }),
    ).toThrow();

    expect(() =>
      parseLayoutDocument({
        layoutVersion: "1.0",
        id: "unsafe",
        root: {
          type: "region",
          id: "root",
          children: [],
          style: "position:fixed",
        },
      }),
    ).toThrow();

    expect(() =>
      parseLayoutDocument({
        layoutVersion: "1.0",
        id: "unsafe",
        root: {
          type: "region",
          id: "root",
          children: [],
          onClick: "alert(1)",
        },
      }),
    ).toThrow();
  });

  it("bounds grid spans and rejects invalid responsive references", () => {
    expect(() =>
      parseLayoutDocument({
        layoutVersion: "1.0",
        id: "bad-grid",
        root: {
          type: "grid",
          id: "grid",
          columns: 12,
          gap: 2,
          children: [
            {
              node: { type: "region", id: "child", children: [] },
              colSpan: 13,
            },
          ],
        },
      }),
    ).toThrow();

    expect(() =>
      parseDashboardDefinition({
        ...dashboard,
        layout: {
          ...dashboard.layout,
          responsive: [{ breakpoint: "unknown", columns: 2 }],
        },
      }),
    ).toThrow();
  });

  it("validates ordered dashboard breakpoints", () => {
    expect(() =>
      parseDashboardDefinition({
        ...dashboard,
        breakpoints: [
          { name: "md", minWidth: 768, columns: 8 },
          { name: "sm", minWidth: 0, columns: 4 },
        ],
      }),
    ).toThrow();
  });
});

describe("dashboard contracts", () => {
  it("parses widget definitions and registered widget references", () => {
    expect(parseDashboardDefinition(dashboard).widgets).toHaveLength(3);
  });

  it("rejects duplicate widget ids and unknown widget references", () => {
    expect(() =>
      parseDashboardDefinition({
        ...dashboard,
        widgets: [...dashboard.widgets, dashboard.widgets[0]],
      }),
    ).toThrow();

    expect(() =>
      parseDashboardDefinition({
        ...dashboard,
        layout: {
          ...dashboard.layout,
          children: [
            {
              node: {
                type: "widget",
                id: "unknown-node",
                widgetId: "not-registered",
              },
            },
          ],
        },
      }),
    ).toThrow();
  });

  it("reorders widgets only when the order is a complete permutation", () => {
    expect(reorderWidgetIds(["a", "b", "c"], ["c", "a", "b"])).toEqual([
      "c",
      "a",
      "b",
    ]);
    expect(() => reorderWidgetIds(["a", "b"], ["a", "a"])).toThrow();
    expect(() => reorderWidgetIds(["a", "b"], ["a"])).toThrow();
    expect(() => reorderWidgetIds(["a", "b"], ["a", "x"])).toThrow();
  });
});

describe("layout preference persistence", () => {
  const context = {
    tenantId: "tenant-1",
    userId: "user-1",
    layoutId: "asset-dashboard",
  };
  const preferences = {
    preferenceVersion: "1.0",
    ...context,
    widgetOrder: ["asset-alerts", "asset-count", "asset-chart"],
    hiddenWidgetIds: ["asset-chart"],
    updatedAt: "2026-12-29T00:00:00.000Z",
  };

  it("validates versioned preferences and unique widget ordering", () => {
    expect(LayoutPreferencesSchema.parse(preferences).widgetOrder).toHaveLength(
      3,
    );
    expect(() =>
      LayoutPreferencesSchema.parse({
        ...preferences,
        widgetOrder: ["asset-count", "asset-count"],
      }),
    ).toThrow();
  });

  it("rejects cross-user and unknown-widget preferences", async () => {
    const adapter = { get: vi.fn(), set: vi.fn() };

    await expect(
      saveLayoutPreferences(
        adapter,
        "layout-key",
        { ...preferences, userId: "user-2" },
        context,
        dashboard,
      ),
    ).rejects.toThrow();

    await expect(
      saveLayoutPreferences(
        adapter,
        "layout-key",
        { ...preferences, hiddenWidgetIds: ["unknown"] },
        context,
        dashboard,
      ),
    ).rejects.toThrow();
  });

  it("returns null when preferences are missing", async () => {
    const adapter = { get: vi.fn().mockResolvedValue(null), set: vi.fn() };

    await expect(
      loadLayoutPreferences(adapter, "layout-key", context, dashboard),
    ).resolves.toBeNull();
    expect(adapter.get).toHaveBeenCalledWith("layout-key");
  });

  it("persists validated preferences through an injected adapter", async () => {
    const adapter = {
      get: vi.fn(),
      set: vi.fn().mockResolvedValue(undefined),
    };

    await saveLayoutPreferences(
      adapter,
      "layout-key",
      preferences,
      context,
      dashboard,
    );
    expect(adapter.set).toHaveBeenCalledWith("layout-key", preferences);
  });

  it("fails closed for stored preferences from another tenant or user", async () => {
    const adapter = {
      get: vi.fn().mockResolvedValue({
        ...preferences,
        tenantId: "tenant-2",
      }),
      set: vi.fn(),
    };

    await expect(
      loadLayoutPreferences(adapter, "layout-key", context, dashboard),
    ).resolves.toBeNull();
  });
});
