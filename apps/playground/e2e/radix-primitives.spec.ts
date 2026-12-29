import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("/radix.html");
});

test("mounts the real Radix host adapter in Arabic RTL", async ({ page }) => {
  await expect(page.locator("main.radix-demo")).toHaveCSS("direction", "rtl");
  await expect(
    page.getByRole("heading", { name: "مكوّنات واجهة تفاعلية" }),
  ).toBeVisible();
  await expect(page.getByRole("textbox", { name: "اسم المستخدم" })).toHaveValue(
    "مستخدم تجريبي",
  );
});

test("supports controlled checkbox and switch interaction", async ({
  page,
}) => {
  const checkbox = page.getByRole("checkbox", { name: "استلام التحديثات" });
  await checkbox.check();
  await expect(checkbox).toBeChecked();
  await expect(page.getByText("حالة التحديثات: مفعّلة")).toBeVisible();

  const toggle = page.getByRole("switch", { name: "تفعيل الإشعارات" });
  await toggle.click();
  await expect(toggle).toHaveAttribute("data-state", "checked");
  await expect(page.getByText("الإشعارات: مفعّلة")).toBeVisible();
});

test("opens an accessible dialog and closes it with Escape", async ({
  page,
}) => {
  await page.getByRole("button", { name: "فتح نافذة الإعدادات" }).click();
  const dialog = page.getByRole("dialog", { name: "إعدادات الحساب" });
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveAttribute(
    "aria-describedby",
    "settings-description",
  );
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
});

test("opens Radix Select with the keyboard and selects an option", async ({
  page,
}) => {
  const trigger = page.getByRole("combobox", { name: "القسم" });
  await trigger.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("listbox")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("listbox")).toBeHidden();

  await trigger.click();
  await page.getByRole("option", { name: "الموارد البشرية" }).click();
  await expect(page.getByText("القسم المحدد: الموارد البشرية")).toBeVisible();
});
test("supports keyboard navigation for dropdown menu and tabs", async ({
  page,
}) => {
  const menuTrigger = page.getByRole("button", { name: "الإجراءات" });
  await menuTrigger.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("menu")).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(page.getByText("تم نسخ السجل")).toBeVisible();

  const profile = page.getByRole("tab", { name: "الملف الشخصي" });
  await profile.focus();
  await expect(profile).toHaveAttribute("data-state", "active");
  await page.keyboard.press("ArrowLeft");
  await expect(page.getByRole("tab", { name: "الأمان" })).toHaveAttribute(
    "data-state",
    "active",
  );
  await expect(
    page.getByText("إعدادات الأمان والتحقق من الهوية."),
  ).toBeVisible();
});

test("adapts the primitive catalog to narrow mobile viewports", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const cards = await page.locator(".radix-demo-card").all();
  const first = await cards[0].boundingBox();
  const second = await cards[1].boundingBox();
  expect(first).not.toBeNull();
  expect(second).not.toBeNull();
  expect(second!.y).toBeGreaterThan(first!.y + first!.height - 1);
});
