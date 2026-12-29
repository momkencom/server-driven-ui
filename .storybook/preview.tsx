import type { Preview } from "@storybook/react-vite";
import "../packages/tokens/src/tokens.css";
import "../apps/playground/src/style.css";
import "../packages/primitives/src/primitives.css";
import "./preview.css";

const preview: Preview = {
  globalTypes: {
    direction: {
      description: "Text direction",
      toolbar: {
        title: "Direction",
        icon: "globe",
        items: [
          { value: "ltr", title: "LTR" },
          { value: "rtl", title: "RTL" },
        ],
        dynamicTitle: true,
      },
    },
    theme: {
      description: "SDUI semantic theme",
      toolbar: {
        title: "Theme",
        icon: "paintbrush",
        items: [
          { value: "light", title: "Light" },
          { value: "dark", title: "Dark" },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: { direction: "ltr", theme: "light" },
  decorators: [
    (Story, context) => (
      <div
        className="sdui-story-frame"
        dir={context.globals.direction === "rtl" ? "rtl" : "ltr"}
        lang={context.globals.direction === "rtl" ? "ar" : "en"}
        data-sdui-theme={context.globals.theme === "dark" ? "dark" : "light"}
        data-sdui-density="comfortable"
      >
        <Story />
      </div>
    ),
  ],
  parameters: {
    layout: "padded",
    controls: { expanded: true },
    actions: { argTypesRegex: "^on[A-Z].*" },
    options: {
      storySort: {
        order: ["Introduction", "Document examples", "Component coverage"],
      },
    },
  },
};

export default preview;
