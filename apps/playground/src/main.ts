import { type UiDocument } from "@momken/sdui-core";
import { createJsonDocumentRegistry } from "@momken/sdui-json";
import { createReactDocumentLoader } from "@momken/sdui-react";
import dashboardFixture from "../../../examples/documents/dashboard.json";
import dataGridFixture from "../../../examples/documents/data-grid.json";
import employeeFormFixture from "../../../examples/documents/employee-form.json";
import { createPlaygroundDocumentSource } from "./document-source.js";
import { derivePlaygroundState } from "./playground-state.js";
import { mountTrustedPreview } from "./react-preview.js";
import "./style.css";

const samples: Record<string, UiDocument> = {
  "employee-form": employeeFormFixture as UiDocument,
  "data-grid": dataGridFixture as UiDocument,
  dashboard: dashboardFixture as UiDocument,
};
const documentRegistry = createJsonDocumentRegistry(
  Object.values(samples).map((documentValue) => ({
    id: documentValue.id,
    document: documentValue,
  })),
);

const app = document.querySelector<HTMLDivElement>("#app");
if (!app) throw new Error("Playground root element was not found.");

app.innerHTML = `
  <header class="topbar">
    <a class="brand" href="#" aria-label="Momken SDUI Playground home"><span class="brand-mark">M</span><span>Momken <strong>SDUI</strong></span></a>
    <span class="topbar-note">Protocol v1.0 · JSON and HTTP sources</span>
  </header>
  <main class="workspace">
    <section class="intro">
      <div><p class="eyebrow">DEVELOPER TOOLKIT</p><h1>Server-Driven UI Playground</h1><p class="muted">Load a declarative document from local JSON or an HTTP API, validate its protocol contract, and preview only trusted components.</p></div>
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
    <section class="source-toolbar" aria-label="Document source">
      <div class="source-control">
        <label class="control-label" for="source-mode">Document source</label>
        <select id="source-mode">
          <option value="json">Local JSON</option>
          <option value="http">HTTP API</option>
        </select>
      </div>
      <div class="source-control source-url-control">
        <label class="control-label" for="api-base-url">API base URL</label>
        <input id="api-base-url" type="url" value="http://localhost:3000/v1" placeholder="https://api.example.com/v1" autocomplete="url" />
      </div>
      <div class="source-control source-id-control">
        <label class="control-label" for="document-id">Document ID</label>
        <input id="document-id" type="text" value="employees.create" spellcheck="false" />
      </div>
      <button id="load-source" class="button button-primary" type="button">Load document</button>
      <span id="source-status" class="source-status" role="status" aria-live="polite">Using local JSON fixtures</span>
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
    <footer class="footnote">JSON and HTTP documents use the same validated DocumentSource contract and React renderer. The component registry is fixed and application-owned. Remote documents cannot provide HTML, event handlers, imports, or component implementations.</footer>
  </main>
`;

const editor = app.querySelector<HTMLTextAreaElement>("#editor")!;
const sampleSelect = app.querySelector<HTMLSelectElement>("#sample")!;
const directionSelect = app.querySelector<HTMLSelectElement>("#direction")!;
const sourceMode = app.querySelector<HTMLSelectElement>("#source-mode")!;
const apiBaseUrl = app.querySelector<HTMLInputElement>("#api-base-url")!;
const documentIdInput = app.querySelector<HTMLInputElement>("#document-id")!;
const loadButton = app.querySelector<HTMLButtonElement>("#load-source")!;
const sourceStatus = app.querySelector<HTMLSpanElement>("#source-status")!;
const status = app.querySelector<HTMLSpanElement>("#validation-status")!;
const errorPanel = app.querySelector<HTMLPreElement>("#validation-error")!;
const preview = app.querySelector<HTMLDivElement>("#preview")!;
const previewRenderer = mountTrustedPreview(preview);
const meta = app.querySelector<HTMLSpanElement>("#document-meta")!;
const previewDirection =
  app.querySelector<HTMLSpanElement>("#preview-direction")!;
let selectedSample = "employee-form";
let activeLoadController: AbortController | undefined;
let loadSequence = 0;

function updatePreview(
  documentValue: UiDocument,
  direction: "ltr" | "rtl",
  locale: string,
): void {
  previewRenderer.render(documentValue, direction, locale);
  previewDirection.textContent = direction.toUpperCase();
}

function validateAndRender(): void {
  const state = derivePlaygroundState(
    editor.value,
    directionSelect.value as "auto" | "ltr" | "rtl",
  );
  if (!state.ok) {
    status.className = "status status-error";
    status.textContent = "Invalid document";
    errorPanel.textContent = state.validation.error;
    meta.textContent = "Document not rendered";
    previewRenderer.clear();
    previewDirection.textContent = "—";
    preview.lang = "en";
    return;
  }

  status.className = "status status-valid";
  status.textContent = "Valid protocol";
  errorPanel.textContent = "";
  meta.textContent = [
    state.validation.document.id,
    state.validation.document.locale,
  ].join(" · ");
  updatePreview(state.validation.document, state.direction, state.locale);
}

function loadSample(id: string): void {
  activeLoadController?.abort();
  selectedSample = id;
  const documentValue = samples[id];
  if (!documentValue) {
    throw new Error(`Unknown Playground sample: ${id}`);
  }
  editor.value = JSON.stringify(documentValue, null, 2);
  documentIdInput.value = documentValue.id;
  sampleSelect.value = id;
  sourceMode.value = "json";
  apiBaseUrl.disabled = true;
  directionSelect.value = "auto";
  sourceStatus.textContent = "Using local JSON fixtures";
  validateAndRender();
}

async function loadFromSelectedSource(): Promise<void> {
  const requestId = ++loadSequence;
  activeLoadController?.abort();
  const controller = new AbortController();
  activeLoadController = controller;
  loadButton.disabled = true;
  sourceStatus.className = "source-status";
  sourceStatus.textContent = "Loading document…";

  try {
    const source = createPlaygroundDocumentSource({
      mode: sourceMode.value as "json" | "http",
      registry: documentRegistry,
      baseUrl: apiBaseUrl.value,
    });
    const loadAndRender = createReactDocumentLoader(source, (documentValue) => {
      editor.value = JSON.stringify(documentValue, null, 2);
      documentIdInput.value = documentValue.id;
      directionSelect.value = "auto";
      validateAndRender();
    });
    await loadAndRender(documentIdInput.value.trim(), {
      signal: controller.signal,
    });
    if (requestId === loadSequence) {
      sourceStatus.className = "source-status source-status-success";
      sourceStatus.textContent =
        sourceMode.value === "json"
          ? "Loaded from local JSON"
          : "Loaded from HTTP API";
    }
  } catch (error) {
    if (controller.signal.aborted || requestId !== loadSequence) return;
    sourceStatus.className = "source-status source-status-error";
    sourceStatus.textContent =
      error instanceof Error ? error.message : "Unable to load document.";
  } finally {
    if (requestId === loadSequence) {
      loadButton.disabled = false;
      activeLoadController = undefined;
    }
  }
}

editor.addEventListener("input", validateAndRender);
directionSelect.addEventListener("change", validateAndRender);
sampleSelect.addEventListener("change", () => loadSample(sampleSelect.value));
sourceMode.addEventListener("change", () => {
  apiBaseUrl.disabled = sourceMode.value !== "http";
  sourceStatus.className = "source-status";
  sourceStatus.textContent =
    sourceMode.value === "http"
      ? "Ready to connect to the configured HTTP API"
      : "Using local JSON fixtures";
});
loadButton.addEventListener("click", () => void loadFromSelectedSource());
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
