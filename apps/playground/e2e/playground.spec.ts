import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("loads the trusted Arabic RTL React preview", async ({ page }) => {
  await expect(page.locator("#validation-status")).toHaveText(
    "Valid protocol",
  );
  await expect(page.locator("#preview .preview-document")).toHaveAttribute(
    "dir",
    "rtl",
  );
  await expect(page.locator("#preview .preview-page h3")).toHaveText(
    "إنشاء موظف",
  );
  await expect(page.locator("#preview input")).toHaveCount(2);
  await expect(page.locator("#preview input").first()).toBeDisabled();
});

test("clears the preview when the JSON document becomes invalid", async ({
  page,
}) => {
  await page.getByLabel("UI document JSON editor").fill("{");
  await expect(page.locator("#validation-status")).toHaveText(
    "Invalid document",
  );
  await expect(page.locator("#preview .preview-document")).toHaveCount(0);
  await expect(page.locator("#validation-error")).not.toBeEmpty();
});

test("keeps unknown server components inert and never interprets HTML", async ({
  page,
}) => {
  const document = {
    protocolVersion: "1.0",
    id: "untrusted-preview",
    locale: "en",
    direction: "ltr",
    theme: { mode: "light", density: "comfortable" },
    root: {
      id: "untrusted-root",
      component: "UntrustedWidget",
      props: {
        onClick: "execute",
        dangerouslySetInnerHTML: { __html: "<script>alert(1)</script>" },
        html: "<img src=x onerror=alert(1)>",
      },
    },
  };

  await page
    .getByLabel("UI document JSON editor")
    .fill(JSON.stringify(document));
  await expect(page.locator("#validation-status")).toHaveText("Valid protocol");
  await expect(
    page.locator('#preview [data-component="UntrustedWidget"]'),
  ).toBeVisible();
  await expect(page.locator("#preview script, #preview img")).toHaveCount(0);
});

test("keeps declarative actions disabled in the preview", async ({ page }) => {
  const document = {
    protocolVersion: "1.0",
    id: "inert-action",
    locale: "en",
    direction: "ltr",
    theme: { mode: "light", density: "comfortable" },
    root: {
      id: "save-button",
      component: "Button",
      props: { label: "Save" },
      actions: [
        {
          id: "save",
          type: "submit",
          target: "records.save",
          payload: { source: "playwright" },
        },
      ],
    },
  };

  await page
    .getByLabel("UI document JSON editor")
    .fill(JSON.stringify(document));
  await expect(page.locator("#preview button")).toHaveText("Save");
  await expect(page.locator("#preview button")).toBeDisabled();
});

test("stacks editor and preview panels on mobile widths", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();

  const editor = await page.locator(".editor-panel").boundingBox();
  const preview = await page.locator(".preview-panel").boundingBox();

  expect(editor).not.toBeNull();
  expect(preview).not.toBeNull();
  expect(preview!.y).toBeGreaterThanOrEqual(editor!.y + editor!.height - 1);
});

test("keeps editor and preview side by side on desktop widths", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.reload();

  const editor = await page.locator(".editor-panel").boundingBox();
  const preview = await page.locator(".preview-panel").boundingBox();

  expect(editor).not.toBeNull();
  expect(preview).not.toBeNull();
  expect(preview!.x).toBeGreaterThan(editor!.x);
  expect(Math.abs(preview!.y - editor!.y)).toBeLessThan(2);
});

test("loads a bundled JSON document through the source selector", async ({
  page,
}) => {
  await page.locator("#source-mode").selectOption("json");
  await page.getByLabel("Document ID").fill("employees.create");
  await page.getByRole("button", { name: "Load document" }).click();

  await expect(page.locator("#source-status")).toHaveText(
    "Loaded from local JSON",
  );
  await expect(page.locator("#validation-status")).toHaveText("Valid protocol");
  await expect(page.locator("#preview .preview-document")).toHaveAttribute(
    "dir",
    "rtl",
  );
});

test("loads an HTTP API document into the same trusted React preview", async ({
  page,
}) => {
  const remoteDocument = {
    protocolVersion: "1.0",
    id: "employees.create",
    locale: "en",
    direction: "ltr",
    theme: { mode: "light", density: "comfortable" },
    root: {
      id: "remote-root",
      component: "Page",
      props: { title: "Remote API document" },
    },
  };
  let requestedUrl = "";
  await page.route(
    "https://mock-api.test/v1/sdui/documents/employees.create",
    async (route) => {
      requestedUrl = route.request().url();
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(remoteDocument),
      });
    },
  );

  await page.locator("#source-mode").selectOption("http");
  await page.getByLabel("API base URL").fill("https://mock-api.test/v1");
  await page.getByLabel("Document ID").fill("employees.create");
  await page.getByRole("button", { name: "Load document" }).click();

  await expect(page.locator("#source-status")).toHaveText(
    "Loaded from HTTP API",
  );
  await expect(page.locator("#validation-status")).toHaveText("Valid protocol");
  await expect(page.locator("#preview .preview-page h3")).toHaveText(
    "Remote API document",
  );
  await expect(page.locator("#preview .preview-document")).toHaveAttribute(
    "dir",
    "ltr",
  );
  expect(requestedUrl).toBe(
    "https://mock-api.test/v1/sdui/documents/employees.create",
  );
});

test(
  "loads a document from the running local mock API without network stubs",
  async ({ page }) => {
    await page.locator("#source-mode").selectOption("http");
    await page.getByLabel("API base URL").fill("http://127.0.0.1:3000/v1");
    await page.getByLabel("Document ID").fill("employees.create");
    await page.getByRole("button", { name: "Load document" }).click();

    await expect(page.locator("#source-status")).toHaveText(
      "Loaded from HTTP API",
    );
    await expect(page.locator("#validation-status")).toHaveText(
      "Valid protocol",
    );
    await expect(page.locator("#preview .preview-page h3")).toHaveText(
      "إنشاء موظف",
    );
    await expect(page.locator("#preview .preview-document")).toHaveAttribute(
      "dir",
      "rtl",
    );
  },
);
