import { describe, expect, it } from "vitest";
import { parseUiDocument } from "@momken/sdui-core";
import { convertEduErpDocument, type EduErpUiDocument } from "./index.js";

const base: EduErpUiDocument = {
  id: "doc-1",
  code: "student.detail",
  tenantId: "tenant-1",
  moduleCode: "students",
  modelCode: "student",
  viewType: "detail360",
  version: 7,
  status: "published",
  titleEn: "Student",
  titleAr: "الطالب",
  layout: { frame: "editorial", columns: 2 },
  dataSource: { endpoint: "https://untrusted.example/api" },
  actions: [
    {
      code: "student.save",
      labelEn: "Save",
      labelAr: "حفظ",
      kind: "create",
      permission: "student.write",
    },
  ],
  nodes: [
    {
      type: "form_section",
      id: "identity",
      titleEn: "Identity",
      titleAr: "البيانات",
      fields: [
        {
          field: "name",
          widget: "text",
          labelEn: "Name",
          labelAr: "الاسم",
          requiredWhen: "status == active",
        },
        {
          field: "active",
          widget: "switch",
          labelEn: "Active",
          labelAr: "نشط",
        },
      ],
    },
    {
      type: "detail_tabs",
      id: "details",
      tabs: [
        {
          id: "profile",
          labelEn: "Profile",
          labelAr: "الملف",
          fields: [
            {
              field: "email",
              widget: "email",
              labelEn: "Email",
              labelAr: "البريد",
            },
          ],
        },
      ],
    },
  ],
};

const translateCondition = (expression: string) => ({
  field: "status",
  operator: "equals",
  value: expression.includes("active"),
});

describe("convertEduErpDocument", () => {
  it("converts published documents into validated protocol documents", () => {
    const result = parseUiDocument(
      convertEduErpDocument(base, {
        locale: "ar",
        direction: "rtl",
        dataSourceId: "students.read",
        translateCondition,
      }),
    );

    expect(result.locale).toBe("ar");
    expect(result.direction).toBe("rtl");
    expect(result.root.props?.title).toBe("الطالب");
    expect(result.root.props?.documentVersion).toBe(7);
    expect(
      result.root.children?.[0]?.children?.[0]?.props?.requiredWhen,
    ).toEqual({
      field: "status",
      operator: "equals",
      value: true,
    });
    expect(result.root.children?.[1]?.component).toBe("Tabs");
    expect(result.root.children?.[1]?.children?.[0]?.component).toBe(
      "TabsList",
    );
    expect(
      result.root.children?.[1]?.children?.[0]?.children?.[0]?.component,
    ).toBe(
      "TabsTrigger",
    );
    expect(result.root.children?.[1]?.children?.[1]?.component).toBe(
      "TabsContent",
    );
    expect(result.root.actions?.[0]?.target).toBe("student.save");
    expect(JSON.stringify(result)).not.toContain("untrusted.example");
    expect(JSON.stringify(result)).not.toContain("student.write");
  });

  it("rejects drafts and archived documents", () => {
    expect(() =>
      convertEduErpDocument(
        { ...base, status: "draft" },
        {
          locale: "en",
          direction: "ltr",
          dataSourceId: "students.read",
        },
      ),
    ).toThrow("Only published");
  });

  it("fails closed for unsupported expressions", () => {
    expect(() =>
      convertEduErpDocument(base, {
        locale: "en",
        direction: "ltr",
        dataSourceId: "students.read",
      }),
    ).toThrow("Unsupported Edu-ERP condition");
  });

  it("rejects arbitrary endpoint strings as data source identifiers", () => {
    expect(() =>
      convertEduErpDocument(base, {
        locale: "en",
        direction: "ltr",
        dataSourceId: "https://evil.example",
        translateCondition,
      }),
    ).toThrow("Host data source identifier");
  });

  it("accepts UUID-shaped tenant identifiers without interpreting them", () => {
    const result = convertEduErpDocument(
      { ...base, tenantId: "2f3a6e9d-7b4c-4e8a-9f1d-2c3b4a5d6e7f" },
      {
        locale: "en",
        direction: "ltr",
        dataSourceId: "students.read",
        translateCondition,
      },
    );

    expect(result.root.props?.tenantScope).toBe(
      "2f3a6e9d-7b4c-4e8a-9f1d-2c3b4a5d6e7f",
    );
  });

  it("requires trusted translation for metric expressions", () => {
    const document: EduErpUiDocument = {
      ...base,
      nodes: [
        {
          type: "metric_strip",
          id: "metrics",
          metrics: [
            {
              labelEn: "Count",
              labelAr: "العدد",
              valueExpr: "recordsCount",
            },
          ],
        },
      ],
    };

    expect(() =>
      convertEduErpDocument(document, {
        locale: "en",
        direction: "ltr",
        dataSourceId: "students.read",
      }),
    ).toThrow("Unsupported Edu-ERP metric expression");

    const result = convertEduErpDocument(document, {
      locale: "en",
      direction: "ltr",
      dataSourceId: "students.read",
      translateMetricExpression: () => 42,
    });
    expect(result.root.children?.[0]?.props?.metrics).toEqual([
      { label: "Count", value: 42, tone: "default" },
    ]);
  });

  it("maps actions declaratively without carrying permission claims", () => {
    const result = convertEduErpDocument(base, {
      locale: "en",
      direction: "ltr",
      dataSourceId: "students.read",
      translateCondition,
    });

    expect(result.root.actions?.[0]).toMatchObject({
      id: "student.save",
      type: "submit",
      target: "student.save",
    });
    expect(result.root.actions?.[0]?.payload).toBeUndefined();
  });
});
