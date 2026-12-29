import { type UiDocument, type UiNode } from "@momken/sdui-core";
import dashboardFixture from "../../../examples/documents/dashboard.json";
import dataGridFixture from "../../../examples/documents/data-grid.json";
import employeeFormFixture from "../../../examples/documents/employee-form.json";
import { validateDocumentText } from "./document.js";
import "./style.css";

const samples: Record<string, UiDocument> = {
  "employee-form": employeeFormFixture as UiDocument,
  "data-grid": dataGridFixture as UiDocument,
  dashboard: dashboardFixture as UiDocument,
};

const app = document.querySelector<HTMLDivElement>("#app");
if (!app) throw new Error("Playground root element was not found.");

app.innerHTML = `
  <header class="topbar">
    <a class="brand" href="#" aria-label="Momken SDUI Playground home"><span class="brand-mark">M</span><span>Momken <strong>SDUI</strong></span></a>
    <span class="topbar-note">Protocol v1.0 · Local validation</span>
  </header>
  <main class="workspace">
    <section class="intro">
      <div><p class="eyebrow">DEVELOPER TOOLKIT</p><h1>Server-Driven UI Playground</h1><p class="muted">Edit a declarative document, validate its protocol contract, and preview only trusted components.</p></div>
      <span class="safe-pill"><span></span> No code execution</span>
    </section>
    <section class="toolbar" aria-label="Playground controls">
      <label class="control-label" for="sample">Example</label>
      <select id="sample">
        <option value="employee-form">Employee form · العربية</option>
        <option value="data-grid">Data grid · English</option>
        <option value="dashboard">Dashboard · العربية</option>
      </select>
      <label class="control-label" for="direction">Direction</label>
      <select id="direction"><option value="auto">From document</option><option value="rtl">RTL</option><option value="ltr">LTR</option></select>
      <span class="toolbar-spacer"></span>
      <button id="copy" class="button button-quiet" type="button">Copy JSON</button>
      <button id="reset" class="button button-quiet" type="button">Reset</button>
    </section>
    <section class="panels">
      <article class="panel editor-panel">
        <div class="panel-heading"><div><span class="panel-kicker">SOURCE</span><h2>UI Document</h2></div><span id="validation-status" class="status status-pending">Validating</span></div>
        <textarea id="editor" spellcheck="false" aria-label="UI document JSON editor"></textarea>
        <div class="panel-footer"><span id="document-meta">Protocol document</span><span>JSON · Max 256 KB</span></div>
        <pre id="validation-error" class="validation-error" role="status" aria-live="polite"></pre>
      </article>
      <article class="panel preview-panel">
        <div class="panel-heading"><div><span class="panel-kicker">RENDERED OUTPUT</span><h2>Trusted Preview</h2></div><span class="preview-tag">Local registry</span></div>
        <div id="preview" class="preview-surface" aria-live="polite"></div>
        <div class="panel-footer"><span>Actions are displayed, never executed</span><span id="preview-direction">LTR</span></div>
      </article>
    </section>
    <footer class="footnote">Preview uses a fixed, application-owned component registry. Document values are rendered as text; they cannot provide HTML, event handlers, imports, or component implementations.</footer>
  </main>
`;

const editor = app.querySelector<HTMLTextAreaElement>("#editor")!;
const sampleSelect = app.querySelector<HTMLSelectElement>("#sample")!;
const directionSelect = app.querySelector<HTMLSelectElement>("#direction")!;
const status = app.querySelector<HTMLSpanElement>("#validation-status")!;
const errorPanel = app.querySelector<HTMLPreElement>("#validation-error")!;
const preview = app.querySelector<HTMLDivElement>("#preview")!;
const meta = app.querySelector<HTMLSpanElement>("#document-meta")!;
const previewDirection =
  app.querySelector<HTMLSpanElement>("#preview-direction")!;
let selectedSample = "employee-form";
let lastValidDocument: UiDocument | undefined;

export function appendText(
  parent: { textContent: string | null },
  value: unknown,
): void {
  if (typeof value === "string" || typeof value === "number") {
    parent.textContent = String(value);
  }
}

function renderNode(node: UiNode): HTMLElement {
  const props = node.props ?? {};
  const children = node.children ?? [];
  const element = document.createElement("div");
  element.className = "preview-node";

  switch (node.component) {
    case "Page":
    case "Dashboard":
      element.classList.add("preview-page");
      if (props["title"]) {
        const heading = document.createElement("h3");
        appendText(heading, props["title"]);
        element.append(heading);
      }
      if (props["description"]) {
        const description = document.createElement("p");
        description.className = "preview-description";
        appendText(description, props["description"]);
        element.append(description);
      }
      children.forEach((child) => element.append(renderNode(child)));
      return element;
    case "Form":
    case "Toolbar":
    case "Stack":
      element.classList.add(
        node.component === "Toolbar" ? "preview-toolbar" : "preview-stack",
      );
      children.forEach((child) => element.append(renderNode(child)));
      return element;
    case "Grid":
      element.classList.add("preview-grid");
      children.forEach((child) => element.append(renderNode(child)));
      return element;
    case "MetricCard": {
      element.classList.add("metric-card");
      const label = document.createElement("span");
      label.className = "metric-label";
      appendText(label, props["title"] ?? "Metric");
      const value = document.createElement("strong");
      appendText(value, props["value"] ?? "—");
      element.append(label, value);
      return element;
    }
    case "TextField": {
      element.classList.add("field-preview");
      const label = document.createElement("label");
      appendText(label, props["label"] ?? props["name"] ?? "Field");
      const input = document.createElement("input");
      input.type = "text";
      input.placeholder =
        typeof props["placeholder"] === "string" ? props["placeholder"] : "";
      input.required = props["required"] === true;
      input.disabled = true;
      element.append(label, input);
      return element;
    }
    case "Button": {
      element.classList.add("button-preview");
      const button = document.createElement("button");
      button.type = "button";
      button.disabled = true;
      appendText(button, props["label"] ?? "Button");
      element.append(button);
      if ((node.actions ?? []).length > 0) {
        const note = document.createElement("small");
        note.textContent = `Action descriptor · ${node.actions?.length ?? 0}`;
        element.append(note);
      }
      return element;
    }
    case "DataGrid": {
      element.classList.add("grid-preview");
      const title = document.createElement("strong");
      title.textContent = "Data grid";
      const columns = Array.isArray(props["columns"]) ? props["columns"] : [];
      const header = document.createElement("div");
      header.className = "grid-columns";
      columns.forEach((column) => {
        if (column && typeof column === "object" && "header" in column) {
          const cell = document.createElement("span");
          appendText(cell, column["header"]);
          header.append(cell);
        }
      });
      element.append(title, header);
      return element;
    }
    default:
      element.classList.add("unknown-component");
      element.textContent = `Unregistered component: ${node.component}`;
      children.forEach((child) => element.append(renderNode(child)));
      return element;
  }
}

function updatePreview(documentValue: UiDocument): void {
  const direction =
    directionSelect.value === "auto"
      ? documentValue.direction
      : directionSelect.value;
  preview.dir = direction === "auto" ? "ltr" : direction;
  preview.replaceChildren(renderNode(documentValue.root));
  previewDirection.textContent = direction.toUpperCase();
}

function validateAndRender(): void {
  const result = validateDocumentText(editor.value);
  if (!result.ok) {
    lastValidDocument = undefined;
    status.className = "status status-error";
    status.textContent = "Invalid document";
    errorPanel.textContent = result.error;
    meta.textContent = "Document not rendered";
    preview.replaceChildren();
    return;
  }

  lastValidDocument = result.document;
  status.className = "status status-valid";
  status.textContent = "Valid protocol";
  errorPanel.textContent = "";
  meta.textContent = `${result.document.id} · ${result.document.locale}`;
  updatePreview(result.document);
}

function loadSample(id: string): void {
  selectedSample = id;
  editor.value = JSON.stringify(samples[id], null, 2);
  directionSelect.value = "auto";
  validateAndRender();
}

editor.addEventListener("input", validateAndRender);
directionSelect.addEventListener("change", () => {
  if (lastValidDocument) updatePreview(lastValidDocument);
});
sampleSelect.addEventListener("change", () => loadSample(sampleSelect.value));
app
  .querySelector<HTMLButtonElement>("#reset")
  ?.addEventListener("click", () => loadSample(selectedSample));
app
  .querySelector<HTMLButtonElement>("#copy")
  ?.addEventListener("click", async (event) => {
    const button = event.currentTarget as HTMLButtonElement;
    try {
      await navigator.clipboard.writeText(editor.value);
      button.textContent = "Copied";
      window.setTimeout(() => (button.textContent = "Copy JSON"), 1200);
    } catch {
      button.textContent = "Clipboard unavailable";
      window.setTimeout(() => (button.textContent = "Copy JSON"), 1600);
    }
  });

loadSample(selectedSample);
