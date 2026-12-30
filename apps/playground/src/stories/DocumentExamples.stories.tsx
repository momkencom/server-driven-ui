import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import type { UiDocument } from "@momken/sdui-core";
import employeeForm from "../../../../examples/documents/employee-form.json";
import dataGrid from "../../../../examples/documents/data-grid.json";
import dashboard from "../../../../examples/documents/dashboard.json";
import { createTrustedPreviewElement } from "../react-preview.js";

const meta = {
  title: "Document examples",
  parameters: {
    docs: {
      description: {
        component:
          "End-to-end protocol v1.0 examples rendered by the same trusted React registry used by the Playground. Server-provided actions remain inert.",
      },
    },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const ArabicEmployeeForm: Story = {
  render: () =>
    createTrustedPreviewElement(employeeForm as UiDocument, "rtl", "ar"),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const name = canvas.getByRole("textbox", { name: "الاسم الكامل" });
    const submit = canvas.getByRole("button", { name: "حفظ الموظف" });
    await expect(name).toBeDisabled();
    await expect(submit).toBeDisabled();
  },
};

export const EnglishEmployeeGrid: Story = {
  render: () =>
    createTrustedPreviewElement(dataGrid as UiDocument, "ltr", "en"),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Employees")).toBeInTheDocument();
    await expect(
      canvas.getByRole("button", { name: "Refresh" }),
    ).toBeDisabled();
  },
};

export const ArabicOperationsDashboard: Story = {
  render: () =>
    createTrustedPreviewElement(dashboard as UiDocument, "rtl", "ar"),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("لوحة العمليات")).toBeInTheDocument();
    await expect(canvas.getByText("128")).toBeInTheDocument();
    await expect(
      canvas.getByRole("button", { name: "تحديث المؤشرات" }),
    ).toBeDisabled();
  },
};

export const ComponentCoverage: Story = {
  render: () =>
    createTrustedPreviewElement(dashboard as UiDocument, "rtl", "ar"),
  parameters: {
    docs: {
      description: {
        story:
          "The fixture set collectively exercises Page, Dashboard, Form, Toolbar, Stack, Grid, MetricCard, TextField, Button, and DataGrid registry entries. Composite Radix primitives remain a separate host-provided adapter and are not represented as wired until a real React/Radix host adapter is integrated.",
      },
    },
  },
};
