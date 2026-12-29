import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { RadixPrimitivesDemo } from "../radix-primitives.js";

const meta = {
  title: "Host adapter / Radix primitives",
  component: RadixPrimitivesDemo,
  parameters: {
    docs: {
      description: {
        component:
          "Real React and Radix UI packages are supplied by the host application. These stories do not mock Radix components.",
      },
    },
  },
} satisfies Meta<typeof RadixPrimitivesDemo>;

export default meta;
type Story = StoryObj<typeof meta>;

export const InteractiveCatalog: Story = {
  play: async ({ canvasElement, userEvent }) => {
    const canvas = within(canvasElement);
    const checkbox = canvas.getByRole("checkbox", { name: "استلام التحديثات" });
    await userEvent.click(checkbox);
    await expect(checkbox).toBeChecked();

    const toggle = canvas.getByRole("switch", { name: "تفعيل الإشعارات" });
    await userEvent.click(toggle);
    await expect(toggle).toHaveAttribute("data-state", "checked");

    await userEvent.click(
      canvas.getByRole("button", { name: "فتح نافذة الإعدادات" }),
    );
    const dialog = within(document.body).getByRole("dialog", {
      name: "إعدادات الحساب",
    });
    await expect(dialog).toBeVisible();
    await userEvent.keyboard("{Escape}");
    await expect(dialog).not.toBeInTheDocument();
  },
};

export const KeyboardNavigation: Story = {
  play: async ({ canvasElement, userEvent }) => {
    const canvas = within(canvasElement);
    const menuTrigger = canvas.getByRole("button", { name: "الإجراءات" });
    menuTrigger.focus();
    await userEvent.keyboard("{Enter}");
    const menu = within(document.body).getByRole("menu");
    await expect(menu).toBeVisible();
    await userEvent.keyboard("{Enter}");
    await expect(canvas.getByText("تم نسخ السجل")).toBeVisible();

    const profile = canvas.getByRole("tab", { name: "الملف الشخصي" });
    profile.focus();
    await userEvent.keyboard("{ArrowLeft}");
    await expect(canvas.getByRole("tab", { name: "الأمان" })).toHaveAttribute(
      "data-state",
      "active",
    );
  },
};
