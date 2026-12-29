import * as React from "react";
import { createRoot, type Root } from "react-dom/client";
import {
  createComponentRegistry,
  type UiDocument,
} from "@momken/sdui-core";
import {
  createReactRenderer,
  type ReactElementFactory,
} from "@momken/sdui-react";

type PreviewProps = Readonly<Record<string, unknown>> & {
  children?: React.ReactNode;
};

function displayValue(value: unknown, fallback: string): string {
  return typeof value === "string" || typeof value === "number"
    ? String(value)
    : fallback;
}

function Page({ title, description, children }: PreviewProps) {
  return React.createElement(
    "section",
    { className: "preview-page" },
    title
      ? React.createElement("h3", null, displayValue(title, ""))
      : null,
    description
      ? React.createElement(
          "p",
          { className: "preview-description" },
          displayValue(description, ""),
        )
      : null,
    children,
  );
}

function Dashboard(props: PreviewProps) {
  return React.createElement(Page, props);
}

function Form({ children }: PreviewProps) {
  return React.createElement("div", { className: "preview-stack" }, children);
}

function Toolbar({ children }: PreviewProps) {
  return React.createElement(
    "div",
    { className: "preview-toolbar" },
    children,
  );
}

function Stack({ children }: PreviewProps) {
  return React.createElement("div", { className: "preview-stack" }, children);
}

function Grid({ children }: PreviewProps) {
  return React.createElement("div", { className: "preview-grid" }, children);
}

function MetricCard({ title, value }: PreviewProps) {
  return React.createElement(
    "div",
    { className: "metric-card" },
    React.createElement(
      "span",
      { className: "metric-label" },
      displayValue(title, "Metric"),
    ),
    React.createElement("strong", null, displayValue(value, "—")),
  );
}

function TextField({ label, name, placeholder, required }: PreviewProps) {
  const fieldLabel = displayValue(label ?? name, "Field");
  return React.createElement(
    "label",
    { className: "field-preview" },
    fieldLabel,
    React.createElement("input", {
      type: "text",
      placeholder: displayValue(placeholder, ""),
      required: required === true,
      disabled: true,
    }),
  );
}

function Button({ label, actions }: PreviewProps) {
  const count = Array.isArray(actions) ? actions.length : 0;
  return React.createElement(
    "div",
    { className: "button-preview" },
    React.createElement(
      "button",
      { type: "button", disabled: true },
      displayValue(label, "Button"),
    ),
    count > 0
      ? React.createElement(
          "small",
          null,
          `Action descriptor · ${count}`,
        )
      : null,
  );
}

function DataGrid({ columns }: PreviewProps) {
  const safeColumns = Array.isArray(columns) ? columns : [];
  return React.createElement(
    "div",
    { className: "grid-preview" },
    React.createElement("strong", null, "Data grid"),
    React.createElement(
      "div",
      { className: "grid-columns" },
      ...safeColumns.map((column, index) => {
        const header =
          column && typeof column === "object" && "header" in column
            ? column.header
            : undefined;
        return React.createElement(
          "span",
          { key: index },
          displayValue(header, ""),
        );
      }),
    ),
  );
}

const registry = createComponentRegistry({
  Page,
  Dashboard,
  Form,
  Toolbar,
  Stack,
  Grid,
  MetricCard,
  TextField,
  Button,
  DataGrid,
});

const reactAdapter: ReactElementFactory<
  React.ElementType,
  React.ReactElement
> = {
  Fragment: React.Fragment,
  createElement(type, props, ...children) {
    return React.createElement(type, props, ...children);
  },
};

const renderDocument = createReactRenderer(reactAdapter, registry, {
  renderUnknownComponent: ({ componentId, children }) =>
    React.createElement(
      "div",
      { className: "unknown-component", "data-component": componentId },
      ...children,
    ),
});

export function createTrustedPreviewElement(
  document: UiDocument,
  direction: "ltr" | "rtl",
  locale: string,
): React.ReactElement {
  return React.createElement(
    "div",
    {
      className: "preview-document",
      dir: direction,
      lang: locale,
    },
    renderDocument(document),
  );
}

export interface TrustedPreviewMount {
  render(
    document: UiDocument,
    direction: "ltr" | "rtl",
    locale: string,
  ): void;
  clear(): void;
  unmount(): void;
}

export function mountTrustedPreview(
  container: HTMLElement,
): TrustedPreviewMount {
  const root: Root = createRoot(container);
  return {
    render(document, direction, locale) {
      root.render(createTrustedPreviewElement(document, direction, locale));
    },
    clear() {
      root.render(null);
    },
    unmount() {
      root.unmount();
    },
  };
}
