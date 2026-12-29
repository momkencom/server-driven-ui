import { describe, expect, it } from "vitest";
import { parseFormSchema } from "./form-schema.js";

const validSchema = {
  formVersion: "1.0",
  id: "student-enrollment",
  title: { en: "Student enrollment", ar: "تسجيل طالب" },
  fields: [
    {
      id: "name",
      name: "name",
      type: "text",
      label: { en: "Full name", ar: "الاسم الكامل" },
      required: true,
      minLength: 2,
    },
    {
      id: "age",
      name: "age",
      type: "number",
      label: { en: "Age", ar: "العمر" },
      min: 5,
      max: 100,
    },
    {
      id: "startDate",
      name: "startDate",
      type: "date",
      label: { en: "Start date", ar: "تاريخ البدء" },
    },
    {
      id: "status",
      name: "status",
      type: "select",
      label: { en: "Status", ar: "الحالة" },
      options: [
        { value: "active", label: { en: "Active", ar: "نشط" } },
        { value: "inactive", label: { en: "Inactive", ar: "غير نشط" } },
      ],
    },
    {
      id: "guardian",
      name: "guardian",
      type: "text",
      label: { en: "Guardian", ar: "ولي الأمر" },
      visibleWhen: { field: "age", operator: "lessThan", value: 18 },
    },
    {
      id: "consent",
      name: "consent",
      type: "checkbox",
      label: { en: "Consent", ar: "الموافقة" },
    },
  ],
  submitAction: {
    id: "save-student",
    type: "submit",
    target: "students.create",
  },
};

describe("parseFormSchema", () => {
  it("parses the supported field types and localized labels", () => {
    const result = parseFormSchema(validSchema);
    expect(result.formVersion).toBe("1.0");
    expect(result.fields).toHaveLength(6);
    expect(result.fields[0]?.label.ar).toBe("الاسم الكامل");
  });

  it("rejects unsupported field types and malformed constraints", () => {
    expect(() =>
      parseFormSchema({
        ...validSchema,
        fields: [
          {
            id: "x",
            name: "x",
            type: "script",
            label: { en: "X", ar: "س" },
          },
        ],
      }),
    ).toThrow();

    expect(() =>
      parseFormSchema({
        ...validSchema,
        fields: [
          {
            id: "x",
            name: "x",
            type: "number",
            label: { en: "X", ar: "س" },
            min: 10,
            max: 1,
          },
        ],
      }),
    ).toThrow();
  });

  it("requires a submit action descriptor", () => {
    expect(() =>
      parseFormSchema({
        ...validSchema,
        submitAction: { id: "save", type: "invoke" },
      }),
    ).toThrow();
  });

  it("rejects requiredWhen conditions that reference unknown fields", () => {
    expect(() =>
      parseFormSchema({
        ...validSchema,
        fields: [
          {
            id: "employeeNumber",
            name: "employeeNumber",
            type: "text",
            label: { en: "Employee number", ar: "رقم الموظف" },
            requiredWhen: {
              field: "employmentType",
              operator: "equals",
              value: "staff",
            },
          },
        ],
      }),
    ).toThrow("Conditional field references an unknown field");
  });

  it("rejects duplicate field names and unsafe executable properties", () => {
    expect(() =>
      parseFormSchema({
        ...validSchema,
        fields: [
          {
            id: "one",
            name: "same",
            type: "text",
            label: { en: "One", ar: "واحد" },
          },
          {
            id: "two",
            name: "same",
            type: "text",
            label: { en: "Two", ar: "اثنان" },
          },
        ],
      }),
    ).toThrow();
    expect(() =>
      parseFormSchema({
        ...validSchema,
        fields: [
          {
            id: "x",
            name: "x",
            type: "text",
            label: { en: "X", ar: "س" },
            onChange: () => undefined,
          },
        ],
      }),
    ).toThrow();
  });
});
