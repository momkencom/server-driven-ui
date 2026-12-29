import { describe, expect, it } from "vitest";
import { appendText } from "./safe-text.js";

describe("appendText", () => {
  it("writes ordinary strings and numbers through the textContent sink", () => {
    const target: { textContent: string | null } = { textContent: null };
    appendText(target, "Employee");
    expect(target.textContent).toBe("Employee");
    appendText(target, 42);
    expect(target.textContent).toBe("42");
  });

  it("keeps markup-looking and script-looking input as literal text", () => {
    const target: { textContent: string | null } = { textContent: null };
    const hostile = '<img src=x onerror="alert(1)"><script>alert(2)</script>';
    appendText(target, hostile);
    expect(target.textContent).toBe(hostile);
  });

  it("ignores objects, functions, booleans, and null instead of coercing them", () => {
    const target: { textContent: string | null } = { textContent: "unchanged" };
    appendText(target, { toString: () => "<b>unexpected</b>" });
    appendText(target, () => "unexpected");
    appendText(target, true);
    appendText(target, null);
    expect(target.textContent).toBe("unchanged");
  });
});
