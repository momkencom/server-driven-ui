import { describe, expect, it } from "vitest";
import employeeForm from "../../../examples/documents/employee-form.json";
import {
  derivePlaygroundState,
  resolvePreviewDirection,
} from "./playground-state.js";

describe("derivePlaygroundState", () => {
  it("returns a validated document and its direction for valid JSON", () => {
    const state = derivePlaygroundState(JSON.stringify(employeeForm), "auto");

    expect(state.validation.ok).toBe(true);
    expect(state.direction).toBe("rtl");
    expect(state.locale).toBe("ar");
    if (state.validation.ok) {
      expect(state.validation.document.id).toBe("employees.create");
    }
  });

  it(
    "does not retain a renderable document after the source becomes invalid",
    () => {
      const valid = derivePlaygroundState(
        JSON.stringify(employeeForm),
        "auto",
      );
      const invalid = derivePlaygroundState("{", "auto");

      expect(valid.validation.ok).toBe(true);
      expect(invalid.validation.ok).toBe(false);
      expect(invalid.direction).toBeUndefined();
      expect(invalid.locale).toBeUndefined();
      expect(invalid).toHaveProperty("locale", undefined);
      expect("document" in invalid).toBe(false);
    },
  );

  it(
    "applies an explicit RTL or LTR override over the document direction",
    () => {
      const documentValue = { direction: "rtl" as const };

      expect(resolvePreviewDirection(documentValue, "ltr")).toBe("ltr");
      expect(resolvePreviewDirection(documentValue, "rtl")).toBe("rtl");
    },
  );

  it("uses the document direction when the override is automatic", () => {
    expect(resolvePreviewDirection({ direction: "rtl" }, "auto")).toBe(
      "rtl",
    );
    expect(resolvePreviewDirection({ direction: "ltr" }, "auto")).toBe(
      "ltr",
    );
  });

  it("falls back to LTR when both document and override are automatic", () => {
    expect(resolvePreviewDirection({ direction: "auto" }, "auto")).toBe(
      "ltr",
    );
  });
});
