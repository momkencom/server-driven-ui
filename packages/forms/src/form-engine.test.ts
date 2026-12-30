import { describe, expect, it, vi } from "vitest";
import { parseFormSchema } from "./form-schema.js";
import {
  createInitialFormValues,
  getVisibleFields,
  submitForm,
  validateForm,
} from "./form-engine.js";

const schema = parseFormSchema({
  formVersion: "1.0",
  id: "employee",
  title: { en: "Employee", ar: "موظف" },
  fields: [
    {
      id: "name",
      name: "name",
      type: "text",
      label: { en: "Name", ar: "الاسم" },
      required: true,
      minLength: 2,
    },
    {
      id: "age",
      name: "age",
      type: "number",
      label: { en: "Age", ar: "العمر" },
      required: true,
      min: 18,
      max: 65,
      defaultValue: 30,
    },
    {
      id: "department",
      name: "department",
      type: "select",
      label: { en: "Department", ar: "القسم" },
      required: true,
      options: [
        { value: "it", label: { en: "IT", ar: "تقنية المعلومات" } },
        { value: "hr", label: { en: "HR", ar: "الموارد البشرية" } },
      ],
    },
    {
      id: "manager",
      name: "manager",
      type: "text",
      label: { en: "Manager", ar: "المدير" },
      visibleWhen: { field: "age", operator: "greaterThan", value: 25 },
    },
    {
      id: "startDate",
      name: "startDate",
      type: "date",
      label: { en: "Start date", ar: "تاريخ البدء" },
    },
    {
      id: "remote",
      name: "remote",
      type: "checkbox",
      label: { en: "Remote", ar: "عن بعد" },
    },
  ],
  submitAction: { id: "save", type: "submit", target: "employees.create" },
});

describe("createInitialFormValues", () => {
  it("uses declared defaults without inventing values", () => {
    expect(createInitialFormValues(schema)).toEqual({ age: 30 });
  });
});

describe("getVisibleFields", () => {
  it("evaluates declarative conditions against current values", () => {
    expect(
      getVisibleFields(schema, { age: 30 }).map((field) => field.name),
    ).toContain("manager");
    expect(
      getVisibleFields(schema, { age: 20 }).map((field) => field.name),
    ).not.toContain("manager");
  });
});

describe("validateForm", () => {
  it("applies requiredWhen only while its declared condition matches", () => {
    const conditionalSchema = parseFormSchema({
      formVersion: "1.0",
      id: "employee-conditional-required",
      title: { en: "Employee", ar: "موظف" },
      fields: [
        {
          id: "employmentType",
          name: "employmentType",
          type: "select",
          label: { en: "Employment type", ar: "نوع التوظيف" },
          options: [
            { value: "student", label: { en: "Student", ar: "طالب" } },
            { value: "staff", label: { en: "Staff", ar: "موظف" } },
          ],
        },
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
      submitAction: { id: "save", type: "submit", target: "employees.create" },
    });

    const staffWithoutNumber = validateForm(
      conditionalSchema,
      { employmentType: "staff" },
      "en",
    );
    expect(staffWithoutNumber.valid).toBe(false);
    expect(staffWithoutNumber.errors.employeeNumber?.[0]).toContain("required");

    const studentWithoutNumber = validateForm(
      conditionalSchema,
      { employmentType: "student" },
      "en",
    );
    expect(studentWithoutNumber.valid).toBe(true);
    expect(studentWithoutNumber.values).toEqual({ employmentType: "student" });

    const staffWithNumber = validateForm(
      conditionalSchema,
      { employmentType: "staff", employeeNumber: "EMP-100" },
      "en",
    );
    expect(staffWithNumber.valid).toBe(true);
    expect(staffWithNumber.values.employeeNumber).toBe("EMP-100");
  });

  it("applies requiredWhen to checkbox consent fields", () => {
    const conditionalCheckboxSchema = parseFormSchema({
      formVersion: "1.0",
      id: "conditional-consent",
      title: { en: "Consent", ar: "الموافقة" },
      fields: [
        {
          id: "requiresConsent",
          name: "requiresConsent",
          type: "checkbox",
          label: { en: "Consent required", ar: "الموافقة مطلوبة" },
        },
        {
          id: "consent",
          name: "consent",
          type: "checkbox",
          label: { en: "I agree", ar: "أوافق" },
          requiredWhen: {
            field: "requiresConsent",
            operator: "equals",
            value: true,
          },
        },
      ],
      submitAction: { id: "save", type: "submit", target: "consent.save" },
    });

    const result = validateForm(
      conditionalCheckboxSchema,
      { requiresConsent: true, consent: false },
      "ar",
    );
    expect(result.valid).toBe(false);
    expect(result.errors.consent?.[0]).toContain("يجب تحديد");
  });
  it("returns normalized values and validates text, number, select, date and checkbox fields", () => {
    const result = validateForm(
      schema,
      {
        name: "Mona",
        age: "32",
        department: "it",
        manager: "Ali",
        startDate: "2026-12-01",
        remote: true,
      },
      "en",
    );
    expect(result.errors).toEqual({});
    expect(result.valid).toBe(true);
    expect(result.values.age).toBe(32);
  });

  it("returns Arabic messages for required and range errors", () => {
    const result = validateForm(
      schema,
      { name: "", age: "12", department: "unknown" },
      "ar",
    );
    expect(result.valid).toBe(false);
    expect(result.errors.name?.[0]).toContain("مطلوب");
    expect(result.errors.age?.[0]).toContain("18");
    expect(result.errors.department?.[0]).toContain("قيمة");
  });

  it("skips hidden fields and removes their values from the submission payload", () => {
    const result = validateForm(
      schema,
      {
        name: "Mona",
        age: "20",
        department: "hr",
        manager: "stale manager",
      },
      "en",
    );
    expect(result.valid).toBe(true);
    expect(result.values).not.toHaveProperty("manager");
  });

  it("rejects malformed dates, non-numeric values and unchecked required checkboxes", () => {
    const withRequiredCheckbox = parseFormSchema({
      ...schema,
      fields: [
        ...schema.fields,
        {
          id: "terms",
          name: "terms",
          type: "checkbox",
          label: { en: "Terms", ar: "الشروط" },
          required: true,
        },
      ],
    });
    const result = validateForm(
      withRequiredCheckbox,
      {
        name: "Mona",
        age: "many",
        department: "it",
        startDate: "2026-02-31",
        terms: false,
      },
      "en",
    );
    expect(result.valid).toBe(false);
    expect(result.errors.age).toBeDefined();
    expect(result.errors.startDate).toBeDefined();
    expect(result.errors.terms).toBeDefined();
  });
});

describe("submitForm", () => {
  it("dispatches only valid normalized values through the trusted host dispatcher", async () => {
    const dispatch = vi.fn().mockResolvedValue({ id: "employee-1" });
    const result = await submitForm(
      schema,
      { name: "Mona", age: "32", department: "it" },
      dispatch,
      "en",
    );
    expect(result.submitted).toBe(true);
    expect(dispatch).toHaveBeenCalledWith(schema.submitAction, {
      name: "Mona",
      age: 32,
      department: "it",
    });
  });

  it("does not dispatch invalid values", async () => {
    const dispatch = vi.fn();
    const result = await submitForm(
      schema,
      { name: "", age: 10 },
      dispatch,
      "en",
    );
    expect(result.submitted).toBe(false);
    expect(dispatch).not.toHaveBeenCalled();
  });
});
